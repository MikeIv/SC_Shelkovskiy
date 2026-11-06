import { cinemaEndpoint } from '#shared/api/endpoints'
import { defineApiProxy } from '../utils/apiProxy'

export default defineApiProxy(cinemaEndpoint)
