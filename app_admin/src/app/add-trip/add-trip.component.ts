import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { TripDataService } from '../services/trip-data.service';
import { Trip } from '../models/trip';

@Component({
  selector: 'app-add-trip',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './add-trip.component.html',
  styleUrl: './add-trip.component.css'
})
export class AddTripComponent {
  constructor(private trips: TripDataService, private router: Router) {}

  onSubmit(f: NgForm): void {
    const parseNumber = (value: any, fallback = 0) => {
      if (value === undefined || value === null || value === '') {
        return fallback;
      }
      const numeric = Number(value);
      return Number.isFinite(numeric) ? numeric : fallback;
    };
    const parseTags = (value: any): string[] => {
      if (!value) return [];
      return String(value)
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length);
    };

    const startDate = f.value.startDate ? new Date(f.value.startDate) : null;
    const startIso = startDate && Number.isFinite(startDate.getTime()) ? startDate.toISOString() : undefined;

    const body: Partial<Trip> = {
      code: f.value.code,
      name: f.value.name,
      length: f.value.length,
      startDate: startIso,
      start: startIso,
      resort: f.value.resort,
      price: parseNumber(f.value.price),
      capacity: parseNumber(f.value.capacity),
      booked: parseNumber(f.value.booked),
      tags: parseTags(f.value.tags),
      image: f.value.image,
      description: f.value.description
    };
    this.trips.addTrip(body).subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: (err) => console.error('Add trip error', err)
    });
  }
}
