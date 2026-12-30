// What the user reads, in every language of the app. A new language is added here first, and the type checker lists what is missing.
export type Language = 'el' | 'en';
export type Label = Record<Language, string>;
