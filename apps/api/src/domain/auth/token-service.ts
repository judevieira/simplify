export abstract class TokenService {
  abstract issue(userId: string): Promise<string>;
  abstract verify(token: string): Promise<string | null>;
}
