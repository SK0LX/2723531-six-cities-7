import {plainToInstance} from 'class-transformer';
import type {ClassConstructor} from 'class-transformer';
import {validate} from 'class-validator';
import type {ValidatorOptions} from 'class-validator';
import type {NextFunction, Request, Response} from 'express';
import {ValidationError} from '../errors/validation.error.js';
import {reduceValidationErrors} from '../../../helpers/common.js';
import type {Middleware} from './middleware.interface.js';

export class ValidateDtoMiddleware implements Middleware {
  constructor(
    private readonly dto: ClassConstructor<object>,
    private readonly validatorOptions?: ValidatorOptions,
  ) {}

  public async execute(req: Request, _res: Response, next: NextFunction): Promise<void> {
    const body: unknown = req.body;

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      throw new ValidationError('Тело запроса должно быть JSON-объектом.', [
        {property: 'body', messages: ['Передайте JSON-объект.']},
      ]);
    }

    const instance = plainToInstance(this.dto, body);

    const errors = await validate(instance, {
      ...this.validatorOptions,
      validationError: {target: false, value: false},
    });

    if (errors.length > 0) {
      throw new ValidationError('Данные запроса не прошли валидацию.', reduceValidationErrors(errors));
    }

    if (Object.keys(instance).length === 0) {
      throw new ValidationError('Тело запроса должно содержать хотя бы одно поле.', [
        {property: 'body', messages: ['Укажите хотя бы одно поле.']},
      ]);
    }

    req.body = instance;
    next();
  }
}
