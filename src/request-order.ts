// Accept completed refreshes in request order, including error responses.
export class RequestOrder {
  private requested = 0;
  private applied = 0;
  begin() { return ++this.requested; }
  accept(sequence: number) {
    if (sequence < this.applied) return false;
    this.applied = sequence;
    return true;
  }
}
