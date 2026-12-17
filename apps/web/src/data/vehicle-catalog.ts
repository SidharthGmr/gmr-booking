/**
 * The cars a driver can register, and the colours a cab comes in.
 *
 * This is UI vocabulary, not a database table: `Vehicle.make`, `.model` and `.color` are
 * free strings on the API, and admin screens may still type anything. The list keeps the
 * driver portal's spelling consistent ("Maruti Suzuki", not "maruti"/"Maruti"/"MARUTI"),
 * which is what makes the fleet filterable later. Extending it is editing this file.
 *
 * The makes and models are the Indian taxi fleet as it actually is - Dzire, Aura, Etios
 * and Innova country - not a brochure of everything each company sells.
 */

export interface VehicleMake {
  name: string;
  models: string[];
}

export const VEHICLE_CATALOG: VehicleMake[] = [
  {
    name: 'Maruti Suzuki',
    models: ['Dzire', 'Swift', 'Wagon R', 'Celerio', 'Alto K10', 'Baleno', 'Ciaz', 'Ertiga', 'XL6', 'Brezza', 'Eeco'],
  },
  {
    name: 'Hyundai',
    models: ['Aura', 'Grand i10 Nios', 'i20', 'Verna', 'Exter', 'Venue', 'Creta', 'Alcazar'],
  },
  {
    name: 'Tata',
    models: ['Tigor', 'Tiago', 'Altroz', 'Punch', 'Nexon', 'Harrier', 'Safari', 'Tigor EV', 'Nexon EV'],
  },
  {
    name: 'Toyota',
    models: ['Etios', 'Glanza', 'Rumion', 'Urban Cruiser Hyryder', 'Innova Crysta', 'Innova HyCross', 'Camry'],
  },
  {
    name: 'Honda',
    models: ['Amaze', 'City', 'Elevate'],
  },
  {
    name: 'Mahindra',
    models: ['Bolero', 'Bolero Neo', 'Marazzo', 'XUV 3XO', 'XUV400', 'XUV700', 'Scorpio Classic', 'Scorpio-N'],
  },
  {
    name: 'Kia',
    models: ['Carens', 'Sonet', 'Seltos', 'Carnival'],
  },
  {
    name: 'Renault',
    models: ['Kwid', 'Triber', 'Kiger'],
  },
  {
    name: 'Nissan',
    models: ['Magnite'],
  },
  {
    name: 'Skoda',
    models: ['Slavia', 'Kushaq'],
  },
  {
    name: 'Volkswagen',
    models: ['Virtus', 'Taigun'],
  },
  {
    name: 'MG',
    models: ['Hector', 'Astor', 'ZS EV'],
  },
  {
    // The Tempo Traveller class: these are vans, listed because the fleet has a TEMPO cab class.
    name: 'Force Motors',
    models: ['Traveller', 'Urbania'],
  },
];

export interface CabColor {
  name: string;
  /** Swatch only - what the dropdown shows beside the name; the API stores the name. */
  hex: string;
}

export const CAB_COLORS: CabColor[] = [
  { name: 'White', hex: '#F4F4F2' },
  { name: 'Silver', hex: '#C3C8CC' },
  { name: 'Grey', hex: '#6B7280' },
  { name: 'Black', hex: '#1F2328' },
  { name: 'Blue', hex: '#1E4FA3' },
  { name: 'Red', hex: '#C0362C' },
  { name: 'Maroon', hex: '#6E1F2E' },
  { name: 'Yellow', hex: '#F7C948' },
  { name: 'Orange', hex: '#E07A1F' },
  { name: 'Green', hex: '#2F7D4F' },
  { name: 'Brown', hex: '#6B4A2F' },
  { name: 'Beige', hex: '#D9C7A7' },
];
