export interface TransitStop { id: string; name: string }
export interface TransitRoute { id: string; code: string; name: string; stops: TransitStop[] }
export interface RouteSelection { routeId: string; stopId: string; date: string; time: string; endTime?: string }
