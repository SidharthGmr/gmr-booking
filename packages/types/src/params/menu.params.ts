import { MenuLocation } from '../enum/menu-location.enum';
import { Status } from '../enum/status.enum';
import { PageFilterParams } from './page.params';

export interface MenuFilterParams extends PageFilterParams {
  /** Omitted means every location. */
  location?: MenuLocation | null;
  /** Omitted means every status. */
  status?: Status | null;
}
