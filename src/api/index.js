import { eventsApi } from './events.js'
import { galleryApi } from './gallery.js'

export const furryApi = { ...eventsApi, ...galleryApi }
