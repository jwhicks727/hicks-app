import { Crumb } from '../../shell/Link.jsx'

// What Food & Feel's screens share: its colour, its line about who can read it, its header.
export const TINT = '#78772F'
export const PRIVATE = 'Only you can read this: not the rest of the family, and not Claude. The trigger finder works it out here on your phone.'

export const Head = ({ title, crumb = null, eyebrow = null }) => (
  <header className="hero span-6">
    {crumb && <Crumb to={crumb[0]}>{crumb[1]}</Crumb>}
    <span className="kicker">Only you can read this</span>
    <h1 className="greet">{title}</h1>
    {eyebrow && <span className="eyebrow">{eyebrow}</span>}
  </header>
)
