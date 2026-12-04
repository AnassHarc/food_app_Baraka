import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Returns the authenticated user attached to the request by JwtStrategy.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest();
    return request.user;
  },
);
