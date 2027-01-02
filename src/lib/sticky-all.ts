import { sticky } from './sticky'
// 17 December: after the page's first frame. Its first scan reads every stylesheet rule and each sticky's box, and
// ran ahead of that frame (desktop LCP); until then each bar is plain CSS sticky, as on touch.
requestAnimationFrame(() => setTimeout(() => sticky.all()))
