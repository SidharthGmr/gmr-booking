import path from 'path';
import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';

const enumOf = (values: string[]) => ({ type: 'string', enum: values });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: ref('ApiError') } },
});

const definition = {
  openapi: '3.0.3',
  info: {
    title: 'SwiftCab — Taxi Booking API',
    version: '1.0.0',
    description:
      'REST API for customers, drivers and administrators. Sign in via **POST /auth/login**, ' +
      'then click **Authorize** and paste the `accessToken`.\n\n' +
      'Demo accounts (after `npm run db:seed`): `admin@swiftcab.dev / Admin@123`, ' +
      '`customer@swiftcab.dev / Customer@123`, `driver@swiftcab.dev / Driver@123`.',
  },
  servers: [{ url: env.API_PREFIX, description: 'Current server' }],
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'Drivers' },
    { name: 'Vehicles' },
    { name: 'Fares' },
    { name: 'Bookings' },
    { name: 'Payments' },
    { name: 'Reviews' },
    { name: 'Dashboard' },
    { name: 'Fleet', description: 'Admin-owned cars, drivers and rentals' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    parameters: {
      id: { in: 'path', name: 'id', required: true, schema: { type: 'string', format: 'uuid' } },
      page: { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } },
      limit: {
        in: 'query',
        name: 'limit',
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
      },
      search: { in: 'query', name: 'search', schema: { type: 'string' } },
      bookingStatus: {
        in: 'query',
        name: 'status',
        schema: enumOf(['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED', 'COMPLETED', 'CANCELLED']),
      },
    },
    responses: {
      ValidationError: errorResponse('Validation failed'),
      Unauthorized: errorResponse('Missing or invalid token'),
      Forbidden: errorResponse('Insufficient role'),
      NotFound: errorResponse('Resource not found'),
      Conflict: errorResponse('Conflicting state'),
    },
    schemas: {
      ApiError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          code: { type: 'string', example: 'VALIDATION_ERROR' },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: { field: { type: 'string' }, message: { type: 'string' } },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          phone: { type: 'string' },
          role: enumOf(['CUSTOMER', 'DRIVER', 'ADMIN']),
          status: enumOf(['ACTIVE', 'BLOCKED']),
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      RegisterDto: {
        type: 'object',
        required: ['name', 'email', 'phone', 'password', 'role'],
        properties: {
          name: { type: 'string', example: 'Aarav Sharma' },
          email: { type: 'string', format: 'email', example: 'aarav@example.com' },
          phone: { type: 'string', example: '+919812345678' },
          password: { type: 'string', example: 'Secret123' },
          role: enumOf(['CUSTOMER', 'DRIVER']),
          licenseNumber: { type: 'string', description: 'Required for drivers' },
          licenseExpiry: { type: 'string', format: 'date' },
        },
      },
      LoginDto: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', example: 'customer@swiftcab.dev' },
          password: { type: 'string', example: 'Customer@123' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          message: { type: 'string' },
          data: {
            type: 'object',
            properties: {
              accessToken: { type: 'string' },
              tokenType: { type: 'string', example: 'Bearer' },
              expiresIn: { type: 'string', example: '1d' },
              user: ref('User'),
            },
          },
        },
      },
      UpdateProfileDto: {
        type: 'object',
        properties: { name: { type: 'string' }, phone: { type: 'string' } },
      },
      Vehicle: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          make: { type: 'string' },
          model: { type: 'string' },
          year: { type: 'integer' },
          color: { type: 'string' },
          plateNumber: { type: 'string' },
          type: enumOf(['MINI', 'SEDAN', 'SUV']),
          seats: { type: 'integer' },
          isActive: { type: 'boolean' },
        },
      },
      CreateVehicleDto: {
        type: 'object',
        required: ['make', 'model', 'year', 'color', 'plateNumber', 'type', 'seats'],
        properties: {
          make: { type: 'string', example: 'Maruti Suzuki' },
          model: { type: 'string', example: 'Dzire' },
          year: { type: 'integer', example: 2022 },
          color: { type: 'string', example: 'White' },
          plateNumber: { type: 'string', example: 'DL01AB1234' },
          type: enumOf(['MINI', 'SEDAN', 'SUV']),
          seats: { type: 'integer', example: 4 },
        },
      },
      Driver: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          licenseNumber: { type: 'string' },
          licenseExpiry: { type: 'string', format: 'date', nullable: true },
          verificationStatus: enumOf(['PENDING', 'VERIFIED', 'REJECTED']),
          averageRating: { type: 'number' },
          totalRides: { type: 'integer' },
          user: ref('User'),
          availability: {
            type: 'object',
            nullable: true,
            properties: { status: enumOf(['ONLINE', 'OFFLINE', 'ON_TRIP']) },
          },
          vehicles: { type: 'array', items: ref('Vehicle') },
          activeVehicle: { allOf: [ref('Vehicle')], nullable: true },
        },
      },
      FareRule: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          baseFare: { type: 'number' },
          perKmRate: { type: 'number' },
          minimumFare: { type: 'number' },
          isActive: { type: 'boolean' },
        },
      },
      CreateFareRuleDto: {
        type: 'object',
        required: ['name', 'baseFare', 'perKmRate', 'minimumFare'],
        properties: {
          name: { type: 'string', example: 'Standard City Fare' },
          baseFare: { type: 'number', example: 50 },
          perKmRate: { type: 'number', example: 14 },
          minimumFare: { type: 'number', example: 80 },
          isActive: { type: 'boolean' },
        },
      },
      Coordinates: {
        type: 'object',
        required: ['latitude', 'longitude'],
        properties: {
          latitude: { type: 'number', example: 28.6139 },
          longitude: { type: 'number', example: 77.209 },
        },
      },
      FareEstimateRequest: {
        type: 'object',
        required: ['pickup', 'dropoff'],
        properties: { pickup: ref('Coordinates'), dropoff: ref('Coordinates') },
      },
      FareEstimate: {
        type: 'object',
        properties: {
          distanceKm: { type: 'number' },
          estimatedDurationMin: { type: 'integer' },
          baseFare: { type: 'number' },
          perKmRate: { type: 'number' },
          distanceFare: { type: 'number' },
          estimatedFare: { type: 'number' },
        },
      },
      LocationInput: {
        allOf: [
          ref('Coordinates'),
          {
            type: 'object',
            required: ['address'],
            properties: { address: { type: 'string', example: 'Connaught Place, New Delhi' } },
          },
        ],
      },
      CreateBookingDto: {
        type: 'object',
        required: ['pickup', 'dropoff'],
        properties: { pickup: ref('LocationInput'), dropoff: ref('LocationInput') },
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          bookingNumber: { type: 'string', example: 'SC-261208-7KQ4M' },
          status: enumOf(['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED', 'COMPLETED', 'CANCELLED']),
          pickupLocation: ref('LocationInput'),
          dropoffLocation: ref('LocationInput'),
          distanceKm: { type: 'number' },
          estimatedFare: { type: 'number' },
          finalFare: { type: 'number', nullable: true },
          requestedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateReviewDto: {
        type: 'object',
        required: ['bookingId', 'rating'],
        properties: {
          bookingId: { type: 'string', format: 'uuid' },
          rating: { type: 'integer', minimum: 1, maximum: 5 },
          comment: { type: 'string' },
        },
      },
    },
  },
};

export const swaggerSpec = swaggerJsdoc({
  definition,
  // Works for both `tsx` (src/*.ts) and the compiled build (dist/*.js).
  // Globs need forward slashes, even on Windows.
  apis: [path.join(__dirname, '../routes/*.{ts,js}').replace(/\\/g, '/')],
});
