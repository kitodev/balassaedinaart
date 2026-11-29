import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ChatBubbleLeftRightSolid } from "@medusajs/icons"
import { Badge, Button, Container, Heading, Text } from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { sdk } from "../../lib/sdk"

type ContactMessage = {
  id: string
  name: string
  email: string
  subject: string
  body: string
  locale: string
  is_read: boolean
  created_at: string
}

const QUERY_KEY = ["contact-messages"]

/** Admin page listing the messages of the storefront's contact form. */
const MessagesPage = () => {
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => sdk.client.fetch<{ messages: ContactMessage[]; count: number }>("/admin/contact-messages"),
  })
  const markRead = useMutation({
    mutationFn: (message: ContactMessage) =>
      sdk.client.fetch(`/admin/contact-messages/${message.id}`, {
        method: "POST",
        body: { is_read: !message.is_read },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  })

  const messages = data?.messages ?? []

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h1">Messages</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Sent with the contact form of the website.
        </Text>
      </div>
      {isLoading && <Text className="px-6 py-4">Loading…</Text>}
      {!isLoading && messages.length === 0 && <Text className="px-6 py-4">No messages yet.</Text>}
      <ul className="divide-y">
        {messages.map((message) => (
          <li key={message.id} className="px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Text weight="plus">{message.name}</Text>
                <a href={`mailto:${message.email}`} className="text-ui-fg-interactive text-sm">
                  {message.email}
                </a>
                {!message.is_read && <Badge color="blue">New</Badge>}
                <Badge>{message.locale}</Badge>
              </div>
              <Text size="small" className="text-ui-fg-subtle">
                {new Date(message.created_at).toLocaleString("en-GB")}
              </Text>
            </div>
            {message.subject && (
              <Text size="small" weight="plus" className="mt-2">
                {message.subject}
              </Text>
            )}
            <Text className="mt-1 whitespace-pre-line">{message.body}</Text>
            <Button
              size="small"
              variant="secondary"
              className="mt-3"
              isLoading={markRead.isPending && markRead.variables?.id === message.id}
              onClick={() => markRead.mutate(message)}
            >
              {message.is_read ? "Mark as unread" : "Mark as read"}
            </Button>
          </li>
        ))}
      </ul>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Messages",
  icon: ChatBubbleLeftRightSolid,
})

export default MessagesPage
