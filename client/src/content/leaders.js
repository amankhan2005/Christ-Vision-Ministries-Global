/**
 * Leadership. Titles follow the SEO document (church decision 24 Nov 2026):
 * Apostle S. Melvin Waplo = Pastor; Evelyn Makor = Mother Evelyn, Mother of the Church.
 * Rev. James P. Kandakai is NOT listed until his position and identity are confirmed.
 *
 * Pastor Moses Z. Makor's portrait is the 'lead-makor' photo in ./photos.js (leadership arch).
 * photo: null shows a neutral silhouette avatar (components/StaffPortrait.jsx). Add only genuine,
 * identified portraits — never a stand-in face — e.g.
 *   photo: '/images/leaders/melvin-waplo.webp'   (file in client/public/images/leaders/)
 * A photo that fails to load falls back to the avatar automatically.
 */
export const LEADERS = [
  {
    name: "Moses Z. Makor",
    honorific: "Pst.",
    role: "Senior Pastor / General Overseer",
    group: "overseer",
    location: "Massachusetts, USA",
    ministry: "",
    bio: "Pastor Moses Z. Makor, General Overseer of Christ Vision Ministries, is a dedicated and inspiring leader with a passion for guiding his congregation in faith and spiritual growth.",
    photo: null
  },
  {
    name: "Evelyn Makor",
    honorific: "Mother",
    role: "Mother of the Church",
    group: "overseer",
    location: "Massachusetts, USA",
    ministry: "",
    bio: "Evelyn Makor, affectionately known as Mother Evelyn, is a nurturing presence in the church who offers support and care to every member.",
    photo: null
  },
  {
    name: "S. Melvin Waplo",
    honorific: "Apostle",
    role: "Pastor, Liberia",
    group: "pastor",
    location: "Liberia, West Africa",
    ministry: "",
    bio: "",
    photo: null
  },
  {
    name: "Augustine F. Hallie",
    honorific: "Pst.",
    role: "Pastor, Liberia",
    group: "pastor",
    location: "Liberia, West Africa",
    ministry: "",
    bio: "",
    photo: null
  },
  {
    name: "Prince Gweh",
    honorific: "Bro.",
    role: "Coordinator, Men Ministry",
    group: "coordinator",
    location: "",
    ministry: "men-ministry",
    bio: "",
    photo: null
  },
  {
    name: "Sarah Darkoma",
    honorific: "Sis.",
    role: "Coordinator, Women Ministry",
    group: "coordinator",
    location: "",
    ministry: "women-ministry",
    bio: "",
    photo: null
  },
  {
    name: "Vanessa Gweh",
    honorific: "Sis.",
    role: "Coordinator, Children’s Ministry",
    group: "coordinator",
    location: "",
    ministry: "childrens-ministry",
    bio: "",
    photo: null
  },
  {
    name: "Suah Darkoma",
    honorific: "Sis.",
    role: "Coordinator, Children’s Ministry",
    group: "coordinator",
    location: "",
    ministry: "childrens-ministry",
    bio: "",
    photo: null
  },
  {
    name: "Beauty Konie-Zagabe",
    honorific: "Sis.",
    role: "Coordinator, Praise Dance Ministry",
    group: "coordinator",
    location: "",
    ministry: "praise-dance-ministry",
    bio: "",
    photo: null
  },
  {
    name: "Agnes Dao",
    honorific: "Sis.",
    role: "Coordinator, Usher Ministry",
    group: "coordinator",
    location: "",
    ministry: "usher-ministry",
    bio: "",
    photo: null
  }
];
