import { subscriptionMutation } from '#shared/api/mutations'
import { defineApiMutationProxy } from '../utils/apiMutationProxy'

/** Прокси `POST /api/v1/subscriptions` → Laravel по контракту `subscriptionMutation`. */
export default defineApiMutationProxy(subscriptionMutation)
