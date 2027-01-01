export type RequestStatus = "new" | "contacted" | "matched" | "closed";

const NEXT_STATUS: Record<RequestStatus, RequestStatus | null> = {
  new: "contacted",
  contacted: "matched",
  matched: "closed",
  closed: null,
};

export class RequestRuleError extends Error {
  constructor(
    message: string,
    readonly statusCode: number = 400,
  ) {
    super(message);
  }
}

export function isAllowedTransition(current: RequestStatus, next: RequestStatus): boolean {
  return NEXT_STATUS[current] === next;
}

export function canAssignProvider(status: RequestStatus, providerIsActive: boolean): boolean {
  return status !== "closed" && providerIsActive;
}

export function canRemoveProvider(status: RequestStatus): boolean {
  return status !== "matched" && status !== "closed";
}
