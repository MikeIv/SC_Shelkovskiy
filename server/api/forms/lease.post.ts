import { leaseMutation } from '#shared/api/mutations'
import { defineApiMutationProxy } from '../../utils/apiMutationProxy'

/** Прокси `POST /api/v1/forms/lease` → Laravel по контракту `leaseMutation`. */
export default defineApiMutationProxy(leaseMutation)
