export interface Goal {
    id: number;
      title: string;
        description: string | null;
	  target_days: number;
	    start_date: string;
	      active: 0 | 1;
	        created_at: string;
}

export interface CreateGoalDTO {
    title: string;
      description?: string | null;
        target_days: number;
	  start_date: string;
}

export interface UpdateGoalDTO {
    title?: string;
      description?: string | null;
        target_days?: number;
	  start_date?: string;
	    active?: 0 | 1;
}
