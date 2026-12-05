export interface Quote {
  text: string;
  author: string;
  source?: string;
  year?: number;
}

export const quotes: Quote[] = [
 {
    text:"To write is to forget. Literature is the most agreeable way of ignoring life.",
    author: "Fernando Pessoa",
    source: "Portugese poet:Quote of the Day: 13 June",
  },
  {
    text:"One advantage of talking to yourself is that you know at least somebody is listening.",
    Author: "Franklin P Jones",
    source: "A Thought for today, Times of India, Saturday, December 5, 2026",
  },
];

export function getDailyQuote(): Quote {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86400000);
  return quotes[dayOfYear % quotes.length];
}
