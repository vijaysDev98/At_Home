import { API } from '../api';

export const getNearbyPlacesService = async (
  lat: number,
  lng: number,
  category: 'ambulance' | 'liberalNursing' = 'ambulance',
) => {
  return API.Instance.get(API.API_ROUTES.nearbyPlaces, {
    params: { lat, lng, category },
  });
};
