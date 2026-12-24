// Registry of shop interiors by shop name (used by the town builder and the dev harness).
import * as bakery from "./bakery";
import * as diner from "./diner";
import * as hardware from "./hardware";
import * as barber from "./barber";
import * as postoffice from "./postoffice";
import * as books from "./books";
export const INTERIORS = { BAKERY: bakery, DINER: diner, HARDWARE: hardware, BARBER: barber, "POST OFFICE": postoffice, BOOKS: books } as const;
export type ShopName = keyof typeof INTERIORS;
