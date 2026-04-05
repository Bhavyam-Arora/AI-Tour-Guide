/// <reference types="vite/client" />

// Allow importing PNG/JPG assets (used for Leaflet marker icons)
declare module '*.png' {
  const src: string
  export default src
}
