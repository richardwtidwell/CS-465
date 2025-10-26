import { Component, OnInit } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TripDataService } from '../services/trip-data.service';
import { Trip } from '../models/trip';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-edit-trip',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './edit-trip.component.html'
})
export class EditTripComponent implements OnInit {
  tripId = '';
  model: Partial<Trip> = {};
  tagList = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private trips: TripDataService
  ) {}

  ngOnInit(): void {
    this.tripId = this.route.snapshot.params['tripId'];
    if (this.tripId) {
      this.trips.getTripById(this.tripId).subscribe({
        next: (t: Trip) => {
          const startIso = t.startDate ? t.startDate.substring(0, 10) : '';
          this.model = {
            ...t,
            startDate: startIso,
            start: startIso
          };
          this.tagList = (t.tags || []).join(', ');
        },
        error: (err) => console.error('Load trip error', err)
      });
    }
  }

  onSubmit(f: NgForm): void {
    const parseNumber = (value: any, fallback = 0) => {
      if (value === undefined || value === null || value === '') {
        return fallback;
      }
      const numeric = Number(value);
      return Number.isFinite(numeric) ? numeric : fallback;
    };
    const tags = this.tagList
      ? this.tagList.split(',').map((tag) => tag.trim()).filter((tag) => tag.length)
      : [];

    const startDate = f.value.startDate ? new Date(f.value.startDate) : null;
    const startIso = startDate && Number.isFinite(startDate.getTime()) ? startDate.toISOString() : undefined;

    const payload: Partial<Trip> = {
      code: f.value.code,
      name: f.value.name,
      length: f.value.length,
      startDate: startIso,
      start: startIso,
      resort: f.value.resort,
      price: parseNumber(f.value.price, this.model.price ?? 0),
      capacity: parseNumber(f.value.capacity, this.model.capacity ?? 0),
      booked: parseNumber(f.value.booked, this.model.booked ?? 0),
      image: f.value.image,
      description: f.value.description,
      tags
    };

    this.trips.updateTrip(this.tripId, payload).subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: (err) => console.error('Update trip error', err)
    });
  }
}
