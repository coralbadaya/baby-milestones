import { createContext, useContext } from 'react';

/** The Album journey's state and moves; given by `JourneyProvider`. */
export const JourneyContext = createContext(null);

/** The journey, or null outside the provider (tests, the story preview page). */
export function useJourney() {
  return useContext(JourneyContext);
}
