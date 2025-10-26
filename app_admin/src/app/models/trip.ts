export interface Trip {
    _id: string;
    code: string;
    name: string;
    length: string;
    startDate: string;
    start: string;
    resort: string;
    price: number;
    capacity: number;
    booked: number;
    seatsRemaining?: number;
    tags: string[];
    image: string;
    description: string;
    perPerson?: number;
}
