import { GuardConstructor } from './guards';

export type HttpMethod = 'get' | 'post' | 'patch' | 'put' | 'delete';

export interface RouteMetadata {
  method: HttpMethod;
  path: string;
  handlerName: string | symbol;
}

const controllerPrefixMap = new WeakMap<object, string>();
const classGuardsMap = new WeakMap<object, GuardConstructor[]>();
const methodRoutesMap = new WeakMap<object, RouteMetadata[]>();
const methodGuardsMap = new WeakMap<object, Map<string | symbol, GuardConstructor[]>>();

export function Controller(prefix = ''): ClassDecorator {
  return (target) => {
    controllerPrefixMap.set(target, prefix);
  };
}

export function Injectable(): ClassDecorator {
  return () => {
    // Marker decorator following NestJS conventions
  };
}

function createRouteDecorator(method: HttpMethod) {
  return (path = '/'): MethodDecorator => {
    return (target, propertyKey) => {
      const existing = methodRoutesMap.get(target) || [];
      existing.push({ method, path, handlerName: propertyKey });
      methodRoutesMap.set(target, existing);
    };
  };
}

export const Get = createRouteDecorator('get');
export const Post = createRouteDecorator('post');
export const Patch = createRouteDecorator('patch');
export const Put = createRouteDecorator('put');
export const Delete = createRouteDecorator('delete');

export function UseGuards(...guards: GuardConstructor[]) {
  return (
    target: object,
    propertyKey?: string | symbol,
    _descriptor?: PropertyDescriptor
  ): void => {
    if (propertyKey !== undefined) {
      let map = methodGuardsMap.get(target);
      if (!map) {
        map = new Map();
        methodGuardsMap.set(target, map);
      }
      const prev = map.get(propertyKey) || [];
      map.set(propertyKey, [...guards, ...prev]);
    } else {
      const prev = classGuardsMap.get(target) || [];
      classGuardsMap.set(target, [...guards, ...prev]);
    }
  };
}

export function getControllerMetadata(instance: object): {
  prefix: string;
  classGuards: GuardConstructor[];
  routes: RouteMetadata[];
  methodGuards: Map<string | symbol, GuardConstructor[]>;
} {
  const ctor = instance.constructor;
  const proto = Object.getPrototypeOf(instance) as object;

  return {
    prefix: controllerPrefixMap.get(ctor) || '',
    classGuards: classGuardsMap.get(ctor) || [],
    routes: methodRoutesMap.get(proto) || [],
    methodGuards: methodGuardsMap.get(proto) || new Map(),
  };
}
