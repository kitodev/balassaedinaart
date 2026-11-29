import { StepResponse, WorkflowResponse, createStep, createWorkflow } from "@medusajs/framework/workflows-sdk"
import { CONTACT_MODULE } from "../modules/contact"
import type ContactModuleService from "../modules/contact/service"

export type CreateContactMessageInput = {
  name: string
  email: string
  subject: string
  body: string
  locale: string
}

const createContactMessageStep = createStep(
  "create-contact-message",
  async (input: CreateContactMessageInput, { container }) => {
    const service: ContactModuleService = container.resolve(CONTACT_MODULE)
    const message = await service.createContactMessages(input)
    return new StepResponse(message, message.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const service: ContactModuleService = container.resolve(CONTACT_MODULE)
    await service.deleteContactMessages(id)
  }
)

export const createContactMessageWorkflow = createWorkflow(
  "create-contact-message",
  (input: CreateContactMessageInput) => {
    const message = createContactMessageStep(input)
    return new WorkflowResponse(message)
  }
)

export type UpdateContactMessageInput = { id: string; is_read: boolean }

const updateContactMessageStep = createStep(
  "update-contact-message",
  async (input: UpdateContactMessageInput, { container }) => {
    const service: ContactModuleService = container.resolve(CONTACT_MODULE)
    const previous = await service.retrieveContactMessage(input.id)
    const message = await service.updateContactMessages(input)
    return new StepResponse(message, { id: previous.id, is_read: previous.is_read })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const service: ContactModuleService = container.resolve(CONTACT_MODULE)
    await service.updateContactMessages(previous)
  }
)

export const updateContactMessageWorkflow = createWorkflow(
  "update-contact-message",
  (input: UpdateContactMessageInput) => {
    const message = updateContactMessageStep(input)
    return new WorkflowResponse(message)
  }
)
