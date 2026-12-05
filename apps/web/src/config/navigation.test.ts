import { describe, expect, it } from 'vitest';
import { workspaceFeatures } from './navigation';

describe('workspaceFeatures', () => {
  it('keeps what a business had before it chose blocks', () => {
    expect(workspaceFeatures()).toEqual({ bookings: false, catalogue: true, service: false });
    expect(workspaceFeatures({ workflowSettings: { profile: 'ONLINE_RETAIL' }, bookingsEnabled: true }))
      .toEqual({ bookings: true, catalogue: true, service: false });
    expect(workspaceFeatures({ offerings: [], workflowSettings: { profile: 'APPOINTMENT' } }))
      .toEqual({ bookings: true, catalogue: false, service: true });
  });

  it('shows products and bookings together for a mixed business', () => {
    expect(workspaceFeatures({ offerings: ['SELL', 'APPOINTMENTS', 'DROP_OFF'], workflowSettings: { profile: 'APPOINTMENT' } }))
      .toEqual({ bookings: true, catalogue: true, service: false, jobs: true });
  });

  it('follows the chosen blocks over the profile and the old switch', () => {
    expect(workspaceFeatures({ offerings: ['APPOINTMENTS'], workflowSettings: { profile: 'ONLINE_RETAIL' } }))
      .toEqual({ bookings: true, catalogue: false, service: true, jobs: false });
    expect(workspaceFeatures({ offerings: ['SELL'], bookingsEnabled: true, workflowSettings: { profile: 'APPOINTMENT' } }))
      .toEqual({ bookings: false, catalogue: true, service: false, jobs: false });
    expect(workspaceFeatures({ offerings: ['SELL'], serviceSettings: { enabled: true } }))
      .toEqual({ bookings: true, catalogue: true, service: false, jobs: false });
  });
});
