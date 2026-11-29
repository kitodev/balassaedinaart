import { query } from "@/lib/db";
import { markMessageReadAction } from "../../actions/messages";

type Message = {
  id: number;
  name: string;
  email: string;
  subject: string;
  body: string;
  is_read: 0 | 1;
  created_at: Date;
};

export default async function MessagesPage() {
  const messages = await query<Message[]>("SELECT * FROM messages ORDER BY created_at DESC, id DESC LIMIT 200");

  return (
    <div className="max-w-3xl">
      <h1 className="mb-8 text-4xl">Messages</h1>
      {messages.length === 0 && <p className="text-muted">No messages.</p>}
      <ul className="space-y-4">
        {messages.map((message) => (
          <li
            key={message.id}
            className={`bg-white p-5 shadow-sm ${message.is_read ? "opacity-70" : "border-l-4 border-accent"}`}
          >
            <div className="flex flex-wrap justify-between gap-2 text-sm text-muted">
              <span>
                <strong className="text-ink">{message.name}</strong> ·{" "}
                <a
                  href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                  className="underline"
                >
                  {message.email}
                </a>
              </span>
              <span>{new Date(message.created_at).toLocaleString("en-GB")}</span>
            </div>
            <p className="mt-1 font-normal">{message.subject}</p>
            <p className="mt-2 whitespace-pre-line">{message.body}</p>
            {!message.is_read && (
              <form action={markMessageReadAction} className="mt-3">
                <input type="hidden" name="id" value={message.id} />
                <button className="text-sm underline">Mark as read</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
