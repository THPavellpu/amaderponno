/** An error whose message is safe to show. `bn` is the Bengali text shown to shoppers. */
export class UserError extends Error {
  constructor(
    message: string,
    readonly bn?: string,
  ) {
    super(message);
  }
}
