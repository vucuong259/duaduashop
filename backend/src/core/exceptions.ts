export class HttpException extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class BadRequestException extends HttpException {
  constructor(message = 'Dữ liệu không hợp lệ.') {
    super(400, message);
  }
}

export class UnauthorizedException extends HttpException {
  constructor(message = 'Vui lòng đăng nhập để tiếp tục.') {
    super(401, message);
  }
}

export class ForbiddenException extends HttpException {
  constructor(message = 'Bạn không có quyền truy cập.') {
    super(403, message);
  }
}

export class NotFoundException extends HttpException {
  constructor(message = 'Không tìm thấy tài nguyên.') {
    super(404, message);
  }
}

export class ConflictException extends HttpException {
  constructor(message = 'Dữ liệu bị xung đột.') {
    super(409, message);
  }
}
