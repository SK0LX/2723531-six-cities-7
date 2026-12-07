import {inject, injectable} from 'inversify';
import type {Config, RestSchema} from '../../config/index.js';
import {Component} from '../../../types/index.js';
import {DEFAULT_AVATAR_FILENAME} from '../../../modules/user/user.constant.js';
import {STATIC_FILES_ROUTE, STATIC_UPLOAD_ROUTE} from '../rest.constant.js';
import {STATIC_RESOURCE_FIELDS} from './path-transformer.constant.js';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

@injectable()
export class PathTransformer {
  constructor(@inject(Component.Config) private readonly config: Config<RestSchema>) {}

  private transformPath(value: string, field: string): string {
    if (!value || /^https?:\/\//i.test(value)) {
      return value;
    }

    const origin = this.config.get('PUBLIC_URL') || `http://localhost:${this.config.get('PORT')}`;
    const localPath = value.replace(/^\/?img\//, `${STATIC_FILES_ROUTE}/`);

    if (localPath.startsWith('/')) {
      return new URL(localPath, origin).href;
    }

    const route = field === 'avatarPath' && value !== DEFAULT_AVATAR_FILENAME ? STATIC_UPLOAD_ROUTE : STATIC_FILES_ROUTE;
    return new URL(`${route}/${localPath}`, origin).href;
  }

  public execute<T>(data: T): T {
    const stack: unknown[] = [data];

    while (stack.length > 0) {
      const current = stack.pop();

      if (!isObject(current)) {
        continue;
      }

      for (const [field, value] of Object.entries(current)) {
        if (STATIC_RESOURCE_FIELDS.includes(field) && typeof value === 'string') {
          current[field] = this.transformPath(value, field);
        } else if (field === 'images' && Array.isArray(value)) {
          current[field] = value.map((path: unknown) => typeof path === 'string' ? this.transformPath(path, field) : path);
        } else if (isObject(value)) {
          stack.push(value);
        }
      }
    }

    return data;
  }
}
