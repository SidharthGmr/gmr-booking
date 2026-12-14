export interface ICoordinates {
  latitude: number;
  longitude: number;
}

export interface ILocation extends ICoordinates {
  id: string;
  address: string;
}
