import { SHEET_URL } from '../utils/artworkCrop.js';

const DESC_SUFFIX =
  ', painted in flat gouache tones. Printed on archival paper with a soft matte finish.';

export const DEFAULT_CMS_DATA = {
  site: {
    brandName: 'Zestwell',
    collectionKicker: 'YOU ARE WALKING PAST',
    collectionTitle: 'CITRUS SEASON',
    collectionCta: 'ENTER THE COLLECTION',
    taxNote: 'Prices include VAT. Shipping calculated at checkout.',
    currency: 'USD',
    currencies: {
      USD: { code: 'USD', symbol: '$', rate: 1 },
      EUR: { code: 'EUR', symbol: '€', rate: 0.92 },
      GBP: { code: 'GBP', symbol: '£', rate: 0.79 },
    },
  },
  productOptions: {
    papers: ['Art Paper', 'Fine Art Paper', 'Recycled Paper'],
    sizes: [
      '11.7 × 16.5" (A3)',
      '16.5 × 23.4" (A2)',
      '23.4 × 33.1" (A1)',
      '33.1 × 46.8" (A0)',
    ],
    signatures: ['Unsigned', 'Signed and Numbered'],
    frames: [
      { label: 'Unframed', style: 'none' },
      { label: 'Classic Frame', style: 'wood' },
      { label: 'Framed Canvas', style: 'dark' },
    ],
    accordions: [
      {
        id: 'paper-sizes',
        title: 'Paper & Sizes',
        body: 'Art Paper is a smooth 200 gsm matte stock. Fine Art Paper is a 310 gsm cotton rag with a soft texture. Recycled Paper is 100% post-consumer fibre.',
      },
      {
        id: 'delivery-info',
        title: 'Delivery Info',
        body: 'Prints are made to order and ship rolled in a tube within 3–5 working days. Framed pieces ship flat within 7–10 working days.',
      },
      {
        id: 'returns-policy',
        title: 'Returns Policy',
        body: 'Unframed prints can be returned within 30 days in their original tube. Signed editions are final sale.',
      },
    ],
  },
  prints: [
    {
      id: 'lemons-on-gingham',
      slug: 'lemons-on-gingham',
      title: 'Lemons on Gingham',
      artist: 'Tova Lindqvist',
      year: '2024',
      price: 60,
      description: `A sunny tabletop of lemons, a striped jug and blue gingham${DESC_SUFFIX}`,
      media: { type: 'sheet', cropIndex: 0, sheetUrl: SHEET_URL },
    },
    {
      id: 'oranges-and-stripe',
      slug: 'oranges-and-stripe',
      title: 'Oranges & Stripe',
      artist: 'Elise Marten',
      year: '2024',
      price: 60,
      description: `A striped bowl heaped with oranges on a candy-stripe cloth${DESC_SUFFIX}`,
      media: { type: 'sheet', cropIndex: 1, sheetUrl: SHEET_URL },
    },
    {
      id: 'pink-blooms',
      slug: 'pink-blooms',
      title: 'Pink Blooms',
      artist: 'Soren Vale',
      year: '2023',
      price: 55,
      description: `Pink garden flowers in a cobalt striped jug against warm yellow${DESC_SUFFIX}`,
      media: { type: 'sheet', cropIndex: 2, sheetUrl: SHEET_URL },
    },
    {
      id: 'citrus-jug',
      slug: 'citrus-jug',
      title: 'Citrus Jug',
      artist: 'Nora Feldt',
      year: '2024',
      price: 60,
      description: `Leafy lemon branches in a striped jug on a sunlit table${DESC_SUFFIX}`,
      media: { type: 'sheet', cropIndex: 3, sheetUrl: SHEET_URL },
    },
    {
      id: 'teacup-and-lemon',
      slug: 'teacup-and-lemon',
      title: 'Teacup & Lemon',
      artist: 'Ada Kerrow',
      year: '2023',
      price: 50,
      description: `A blue-patterned teacup with a slice of lemon, all morning light${DESC_SUFFIX}`,
      media: { type: 'sheet', cropIndex: 4, sheetUrl: SHEET_URL },
    },
    {
      id: 'blood-orange-bowl',
      slug: 'blood-orange-bowl',
      title: 'Blood Orange Bowl',
      artist: 'Pim Halden',
      year: '2024',
      price: 60,
      description: `Halved blood oranges glowing in a white bowl on deep blue${DESC_SUFFIX}`,
      media: { type: 'sheet', cropIndex: 5, sheetUrl: SHEET_URL },
    },
    {
      id: 'lemon-tree-window',
      slug: 'lemon-tree-window',
      title: 'Lemon Tree, Window',
      artist: 'Ines Morrow',
      year: '2022',
      price: 65,
      description: `A potted lemon tree by an open window on a gingham table${DESC_SUFFIX}`,
      media: { type: 'sheet', cropIndex: 6, sheetUrl: SHEET_URL },
    },
    {
      id: 'grapefruit-halves',
      slug: 'grapefruit-halves',
      title: 'Grapefruit Halves',
      artist: 'Juno Basset',
      year: '2024',
      price: 55,
      description: `Pink grapefruit halves on a hand-painted checked plate${DESC_SUFFIX}`,
      media: { type: 'sheet', cropIndex: 7, sheetUrl: SHEET_URL },
    },
    {
      id: 'daisies-in-stripes',
      slug: 'daisies-in-stripes',
      title: 'Daisies in Stripes',
      artist: 'Wren Calloway',
      year: '2023',
      price: 55,
      description: `White daisies in a tall striped pitcher against blush pink${DESC_SUFFIX}`,
      media: { type: 'sheet', cropIndex: 8, sheetUrl: SHEET_URL },
    },
  ],
  pages: [
    {
      id: 'index',
      slug: 'index',
      navLabel: 'Index',
      showInNav: true,
      template: 'gallery',
      kicker: 'YOU ARE WALKING PAST',
      title: 'CITRUS SEASON',
      ctaLabel: 'ENTER THE COLLECTION',
      ctaTargetSlug: 'shop',
    },
    {
      id: 'shop',
      slug: 'shop',
      navLabel: 'Shop',
      showInNav: true,
      template: 'collection',
      title: 'CITRUS SEASON — ALL PRINTS',
      subtitle:
        'Nine sunlit studies in flat gouache, printed to order on archival paper.',
      printIds: [], // empty array = show all active CMS prints dynamically
    },
    {
      id: 'info',
      slug: 'info',
      navLabel: 'Info',
      showInNav: true,
      template: 'info',
      kicker: 'EXHIBITION NOTES · SEASON 04',
      title: 'ABOUT ZESTWELL',
      subtitle:
        'An independent print gallery dedicated to quiet domestic still lifes, warm pigments, and museum-grade archival editions.',
      sections: [
        {
          heading: 'The Citrus Season Series',
          body: 'Painted over two sunlit summers by nine studio artists, Citrus Season gathers gingham tablecloths, striped stoneware pitchers, and morning fruit in matte flat gouache. Each edition is colour-matched to the original studio proof and printed on demand.',
        },
        {
          heading: 'Archival Craft & Framing',
          body: 'Every print ships with a generous 10 mm warm-cream presentation border and uses pigment inks rated for over a century of lightfastness. Solid oak Classic Frames and matte charcoal Framed Canvas profiles are assembled in-house.',
        },
      ],
      accordions: [
        {
          id: 'studio-hours',
          title: 'Viewing Room & Appointments',
          body: 'Private viewing appointments are held Thursday through Sunday from 11:00 to 18:00. Virtual framing consultations can be requested from any print page.',
        },
        {
          id: 'edition-care',
          title: 'Caring for Matte Gouache Prints',
          body: 'Avoid hanging unglazed prints in direct dampness. When framing, use UV-filtering acrylic or conservation glass with an acid-free spacer.',
        },
      ],
      featuredPrintIds: ['lemons-on-gingham', 'citrus-jug', 'blood-orange-bowl', 'lemon-tree-window'],
    },
    {
      id: 'auctions',
      slug: 'auctions',
      navLabel: 'Auctions',
      showInNav: true,
      template: 'info',
      kicker: 'STUDIO PROOFS & ORIGINAL STUDIES',
      title: 'SEASONAL AUCTIONS',
      subtitle:
        'Twice a year, Zestwell releases signed artist proofs and original gouache studies on cold-pressed cotton rag.',
      sections: [
        {
          heading: 'Winter Table Lot · Opening December 12',
          body: 'Four studio proofs from the Citrus Season archive—including Tova Lindqvist’s preliminary gingham study and Ines Morrow’s window sill sketch—will open for sealed bidding.',
        },
        {
          heading: 'Provenance & Certificates',
          body: 'Every auction lot includes a hand-stamped Zestwell registry card signed by the artist and archivally mounted on museum board.',
        },
      ],
      accordions: [
        {
          id: 'bidding-rules',
          title: 'How Sealed Collector Bidding Works',
          body: 'Registered collectors submit a maximum bid during the 7-day window. Lots close sequentially with a 5-minute soft extension on final bids.',
        },
        {
          id: 'buyer-premium',
          title: 'Buyer Premium & Crating',
          body: 'Zestwell charges no additional buyer premium on studio proofs. Framed original works ship in custom plywood art crates.',
        },
      ],
      featuredPrintIds: ['lemon-tree-window', 'oranges-and-stripe', 'pink-blooms'],
    },
    {
      id: 'help',
      slug: 'help',
      navLabel: 'Help',
      showInNav: true,
      template: 'info',
      kicker: 'COLLECTOR SUPPORT',
      title: 'SHIPPING, FRAMING & RETURNS',
      subtitle:
        'Answers on paper weights, global tube dispatch, custom framing lead times, and returns.',
      sections: [
        {
          heading: 'Worldwide Dispatch',
          body: 'Unframed prints are rolled in acid-free tissue inside heavy-walled kraft tubes and dispatched within 3–5 working days with full tracking.',
        },
        {
          heading: 'Damaged in Transit',
          body: 'If a tube or frame arrives with any transit crease or mark, send a photograph within 7 days of delivery and we will dispatch a complimentary replacement immediately.',
        },
      ],
      accordions: [
        {
          id: 'help-paper',
          title: 'Which paper stock should I choose?',
          body: 'Art Paper (200 gsm) offers a crisp everyday matte finish. Fine Art Paper (310 gsm) is textured cotton rag ideal for floating frames. Recycled Paper (240 gsm) has subtle warm flecks.',
        },
        {
          id: 'help-returns',
          title: 'How do 30-day returns work?',
          body: 'Unframed unsigned prints may be returned within 30 days in their original protective tube for a full refund.',
        },
      ],
      featuredPrintIds: ['teacup-and-lemon', 'grapefruit-halves', 'daisies-in-stripes'],
    },
  ],
};
