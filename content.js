/* ------------------------------------------------------------------ *
 *  Everything the site says lives here.
 * ------------------------------------------------------------------ */

/* Where inquiries go. Until this is filled in, the forms let people copy
   their message but cannot send it. */
export const EMAIL = "bbybollywood@gmail.com";

/* Real press, newest first, e.g.
   { outlet:"Magazine", title:"Headline", year:2026, url:"https://..." } */
export const PRESS = [];

/* One room per flower.
   petals  which lips the flower is made of
   hint    a few words shown in the middle flower on hover
   title   one or two lines on arrival
   line    the sentence you meet first
   beats   the passages on the way through; each has a picture beside it
   images  optional real photos, one per beat: ["work/set-1.jpg", ...]
   ask     which form the room leads to */
export const rooms = [
  { slug: "work", hint: "Everything in one place", n: "Work", petals: ["rainbow"], mix: true, title: ["The", "Work"],
    line: "One idea, carried through as many materials as it needs.",
    beats: [
      { h: "Sets and experiences", p: "Worlds built for brands, made to be stepped into and not just looked at.", to: "sets" },
      { h: "Installations", p: "Immersive pieces for museums, galleries and the spaces in between.", to: "installations" },
      { h: "Fashion", p: "Pieces and settings where the body is part of the artwork.", to: "fashion" },
    ] },
  { slug: "process", hint: "How one idea crosses mediums", n: "Process", petals: ["mauve"], mix: true, title: ["Crossing", "mediums"],
    line: "An idea starts in one medium and comes alive in another.",
    beats: [
      { h: "It begins as an image", p: "A mouth, a petal, a surface that catches the light. Something small enough to hold, with a whole world folded inside it." },
      { h: "It crosses over", p: "The image becomes an object. The object becomes something worn. What is worn asks for a room. She lets each medium answer what the last one couldn’t." },
      { h: "It gets built", p: "Set building gives the idea walls, texture, light and scale, until it is big enough to hold a person." },
      { h: "Someone walks in", p: "Experiential work is finished by the people inside it. They move through it, react to it, and carry it out with them." },
    ] },
  { slug: "sets", hint: "Worlds built for brands to live in", tag: "Sets", n: "Sets & Experiences", petals: ["gold"], title: ["Sets &", "experiences"], ask: "commission", kind: "Set or brand experience",
    line: "A brand can be a place you remember standing in.",
    beats: [
      { h: "Set building", p: "Environments made from the ground up, where every surface belongs to the same idea." },
      { h: "Experiential marketing", p: "Launches, pop-ups and activations treated as artworks first, so people choose to stay in them, and to share them." },
      { h: "Art that does the talking", p: "The message isn’t printed on the wall. It is the wall, the light, and the way you move through the room." },
    ] },
  { slug: "installations", hint: "Art you can walk inside", n: "Installations", petals: ["bubble"], title: ["Immersive", "installations"], ask: "commission", kind: "Installation or museum work",
    line: "Art large enough to get lost inside.",
    beats: [
      { h: "Immersive by nature", p: "Sculpture, image, light and sound brought together until the edges of the piece disappear." },
      { h: "For museums and galleries", p: "Work conceived for exhibition, with the visitor’s path through it designed as carefully as the piece itself." },
      { h: "Made for the space", p: "Each installation begins with the room it will live in: its height, its light, and who will be walking through." },
    ] },
  { slug: "fashion", hint: "The body as a set", n: "Fashion", petals: ["leopard"], title: ["Fashion"], ask: "commission", kind: "Fashion piece or setting",
    line: "The body is the first set she ever built on.",
    beats: [
      { h: "Worn art", p: "Texture, colour and surface taken from the artwork and brought onto skin and cloth." },
      { h: "A world around the clothes", p: "Settings for shoots, shows and presentations, built from the same idea as the garments in them." },
      { h: "Back again", p: "What works on the body returns to the studio, and often grows into the next installation." },
    ] },
  { slug: "commission", hint: "Ask her to make something", n: "Commission", petals: ["red"], title: ["Commission", "a piece"], ask: "commission",
    line: "Bring a feeling. She’ll find its form.",
    beats: [
      { h: "What you can commission", p: "A set or brand experience, an installation for a museum or public space, a fashion piece, or something that doesn’t have a name yet." },
      { h: "What to send", p: "The idea, the place, the date and a sense of budget. Rough is fine. The first conversation is for finding the shape of it." },
    ] },
  { slug: "collaborate", hint: "Make something together", n: "Collaborate", petals: ["swirl"], title: ["Make it", "together"], ask: "collaborate",
    line: "The best ideas arrive with someone else holding the other half.",
    beats: [
      { h: "Who should write", p: "Designers, curators, musicians, photographers, makers and brands with something they can’t finish alone." },
      { h: "Unfinished is welcome", p: "A sketch, a material, an empty room, a question. If it crosses mediums, it’s a good place to begin." },
    ] },
  { slug: "press", hint: "Features, images, interviews", n: "Press", petals: ["purple"], title: ["Press"], ask: "press",
    line: "For writers, editors and curators.",
    beats: [
      { h: "Features and interviews", p: "Ask about the work, the process, or how an image of a mouth turns into a room." },
      { h: "Images and credits", p: "Request high-resolution images, captions and credit lines for publication." },
    ] },
];

/* The three forms */
export const forms = {
  commission: { button: "Start a commission", title: "Start a commission", subject: "Commission", fields: [
    { id: "name", label: "Your name", auto: "name", req: 1 }, { id: "email", label: "Email", type: "email", auto: "email", req: 1 },
    { id: "kind", label: "What would you like made?", options: ["Set or brand experience", "Installation or museum work", "Fashion piece or setting", "Something else"] },
    { id: "when", label: "When and where", hint: "A date, a city, a venue" },
    { id: "budget", label: "Budget, if you have one" },
    { id: "idea", label: "The idea", area: 1, req: 1 } ] },
  collaborate: { button: "Propose a collaboration", title: "Propose a collaboration", subject: "Collaboration", fields: [
    { id: "name", label: "Your name", auto: "name", req: 1 }, { id: "email", label: "Email", type: "email", auto: "email", req: 1 },
    { id: "does", label: "What you do", hint: "And a link to it, if you like" },
    { id: "idea", label: "What could we make?", area: 1, req: 1 } ] },
  press: { button: "Send a press request", title: "Press request", subject: "Press", fields: [
    { id: "name", label: "Your name", auto: "name", req: 1 }, { id: "email", label: "Email", type: "email", auto: "email", req: 1 },
    { id: "outlet", label: "Publication or institution" }, { id: "deadline", label: "Deadline" },
    { id: "idea", label: "What you need", area: 1, req: 1 } ] },
};
