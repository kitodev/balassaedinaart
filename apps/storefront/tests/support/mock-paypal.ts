import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

/**
 * A local, fake PayPal for the e2e tests. It speaks the parts of the PayPal REST API the Medusa PayPal
 * provider uses, and serves an "approval page" with Approve / Cancel buttons instead of PayPal's login.
 */

type MockOrder = {
  id: string;
  amount: string;
  currency: string;
  returnUrl: string;
  cancelUrl: string;
  status: "PAYER_ACTION_REQUIRED" | "APPROVED" | "COMPLETED" | "VOIDED";
  authorizationId?: string;
  captureId?: string;
};

export type MockPayPalState = { orders: MockOrder[] };

const html = (title: string, body: string) =>
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title><body><h1>${title}</h1>${body}</body></html>`;

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString("utf8");
  return text.startsWith("{") ? JSON.parse(text) : {};
}

function send(response: ServerResponse, status: number, body: unknown, type = "application/json") {
  response.writeHead(status, { "Content-Type": `${type}; charset=utf-8` });
  response.end(typeof body === "string" ? body : JSON.stringify(body));
}

function redirect(response: ServerResponse, location: string) {
  response.writeHead(302, { Location: location });
  response.end();
}

function orderJson(order: MockOrder) {
  return {
    id: order.id,
    status: order.status,
    purchase_units: [
      {
        amount: { value: order.amount, currency_code: order.currency },
        payments: {
          authorizations: order.authorizationId
            ? [{ id: order.authorizationId, status: order.captureId ? "CAPTURED" : "CREATED" }]
            : undefined,
          captures: order.captureId ? [{ id: order.captureId, status: "COMPLETED" }] : undefined,
        },
      },
    ],
  };
}

export function startMockPayPal(port: number): Promise<Server> {
  const base = `http://localhost:${port}`;
  const orders = new Map<string, MockOrder>();
  let counter = 0;

  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? "/", base);
    const method = request.method ?? "GET";

    if (method === "POST" && pathname === "/v1/oauth2/token") {
      return send(response, 200, { access_token: "mock-token", expires_in: 3600 });
    }

    if (method === "POST" && pathname === "/v2/checkout/orders") {
      const body = (await readJson(request)) as {
        purchase_units: { amount: { value: string; currency_code: string } }[];
        payment_source: { paypal: { experience_context: { return_url: string; cancel_url: string } } };
      };
      const context = body.payment_source.paypal.experience_context;
      const order: MockOrder = {
        id: `PP-MOCK-${++counter}`,
        amount: body.purchase_units[0].amount.value,
        currency: body.purchase_units[0].amount.currency_code,
        returnUrl: context.return_url,
        cancelUrl: context.cancel_url,
        status: "PAYER_ACTION_REQUIRED",
      };
      orders.set(order.id, order);
      return send(response, 201, {
        id: order.id,
        status: order.status,
        links: [{ rel: "payer-action", href: `${base}/approve/${order.id}` }],
      });
    }

    const orderPath = pathname.match(/^\/v2\/checkout\/orders\/([\w-]+)(\/authorize)?$/);
    if (orderPath) {
      const order = orders.get(orderPath[1]);
      if (!order) return send(response, 404, { name: "RESOURCE_NOT_FOUND" });
      if (method === "POST" && orderPath[2]) {
        if (order.status !== "APPROVED") return send(response, 422, { name: "UNPROCESSABLE_ENTITY" });
        order.status = "COMPLETED";
        order.authorizationId = `AUTH-${order.id}`;
      }
      return send(response, 200, orderJson(order));
    }

    const authorization = pathname.match(/^\/v2\/payments\/authorizations\/AUTH-([\w-]+)\/(capture|void)$/);
    if (method === "POST" && authorization) {
      const order = orders.get(authorization[1]);
      if (!order) return send(response, 404, { name: "RESOURCE_NOT_FOUND" });
      if (authorization[2] === "capture") order.captureId = `CAPTURE-${order.id}`;
      else order.status = "VOIDED";
      return send(response, 201, { id: order.captureId ?? order.authorizationId, status: "COMPLETED" });
    }

    if (method === "POST" && /^\/v2\/payments\/captures\/[\w-]+\/refund$/.test(pathname)) {
      return send(response, 201, { id: `REFUND-${++counter}`, status: "COMPLETED" });
    }

    const approval = pathname.match(/^\/approve\/([\w-]+)(\/(yes|no))?$/);
    if (method === "GET" && approval) {
      const order = orders.get(approval[1]);
      if (!order) return send(response, 404, "no such order", "text/plain");
      if (approval[3] === "yes") {
        order.status = "APPROVED";
        return redirect(response, `${order.returnUrl}&token=${order.id}`);
      }
      if (approval[3] === "no") return redirect(response, order.cancelUrl);
      return send(
        response,
        200,
        html(
          "Mock PayPal",
          `<p id="amount">${order.amount} ${order.currency}</p>
           <a id="approve" href="/approve/${order.id}/yes">Approve</a>
           <a id="cancel" href="/approve/${order.id}/no">Cancel</a>`,
        ),
        "text/html",
      );
    }

    if (pathname === "/__state") return send(response, 200, { orders: [...orders.values()] } satisfies MockPayPalState);
    if (method === "POST" && pathname === "/__reset") {
      orders.clear();
      return send(response, 200, {});
    }
    send(response, 404, { name: "NOT_FOUND" });
  });

  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}
