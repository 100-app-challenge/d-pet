export interface RdevEvent {
  time: {
    secs_since_epoch: number
    nanos_since_epoch: number
  }
  name?: string | null
  event_type: {
    MouseMove?: {
      x: number
      y: number
    }
    KeyPress?: string
    KeyRelease?: string
    /// Mouse Button
    ButtonPress?: string
    ButtonRelease?: string
  }

}
