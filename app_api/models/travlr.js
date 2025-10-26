const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        index: true,
        trim: true
    },
    name: {
        type: String,
        required: true,
        index: true,
        trim: true
    },
    length: { type: String, required: true },
    start: { type: Date },
    startDate: {
        type: Date,
        required: true,
        default: function () {
            if (!this.start) {
                return undefined;
            }
            const candidate = this.start instanceof Date ? this.start : new Date(this.start);
            return Number.isFinite(candidate.getTime()) ? candidate : undefined;
        }
    },
    resort: { type: String, required: true, trim: true },
    capacity: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
        validate: {
            validator: Number.isInteger,
            message: 'capacity must be an integer'
        }
    },
    booked: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
        validate: [
            {
                validator: Number.isInteger,
                message: 'booked must be an integer'
            },
            {
                validator: function (value) {
                    if (typeof this.capacity !== 'number') {
                        return true;
                    }
                    return value <= this.capacity;
                },
                message: 'booked cannot exceed capacity'
            }
        ]
    },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true },
    description: { type: String, required: true },
    tags: {
        type: [String],
        default: [],
        set: (values) => {
            if (!Array.isArray(values)) {
                return [];
            }
            const unique = new Set();
            for (const value of values) {
                if (typeof value !== 'string') continue;
                const trimmed = value.trim();
                if (trimmed) {
                    unique.add(trimmed);
                }
            }
            return Array.from(unique);
        }
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

tripSchema.virtual('perPerson')
    .get(function () {
        return this.price;
    })
    .set(function (value) {
        if (value === undefined || value === null || value === '') {
            this.price = undefined;
            return;
        }
        const numeric = typeof value === 'number' ? value : Number(value);
        this.price = Number.isFinite(numeric) ? numeric : this.price;
    });

tripSchema.virtual('seatsRemaining').get(function () {
    const cap = Number.isFinite(this.capacity) ? this.capacity : 0;
    const used = Number.isFinite(this.booked) ? this.booked : 0;
    return Math.max(cap - used, 0);
});

tripSchema.index({ startDate: 1 });
tripSchema.index({ startDate: 1, name: 1 });

tripSchema.pre('validate', function (next) {
    if (this.startDate && !this.start) {
        this.start = this.startDate;
    }
    if (!this.startDate && this.start) {
        const candidate = this.start instanceof Date ? this.start : new Date(this.start);
        if (Number.isFinite(candidate.getTime())) {
            this.startDate = candidate;
        }
    }
    next();
});

const Trip = mongoose.model('trips', tripSchema);

module.exports = Trip;
