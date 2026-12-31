// MAKUTANONI_BUSINESS_CONTACT_V1

const email = "support@makutanoni.com";
const phone = "+255727722560";

export const businessContact = {
  email,
  emailHref: `mailto:${email}`,
  phone,
  phoneDisplay: "+255 727 722 560",
  phoneHref: `tel:${phone}`,
  location: "Dar es Salaam, Tanzania",
  country: "Tanzania",
  owner: "The Watcher Enterprises",
  technologyProvider: "BlsunTech Dynamics",
} as const;
