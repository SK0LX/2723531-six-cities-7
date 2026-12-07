import {StatusCodes} from 'http-status-codes';
import {HttpError} from './http-error.js';
import type {ValidationErrorField} from '../types/validation-error-field.type.js';

export class ValidationError extends HttpError {
  constructor(message: string, public readonly details: ValidationErrorField[]) {
    super(StatusCodes.BAD_REQUEST, message);
  }
}
