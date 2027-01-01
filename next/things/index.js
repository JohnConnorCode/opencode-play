/* The thing of a word, fetched when he has read it. */
export const thing = (word) => import(`./${word}.js`).then((m) => m.default);
