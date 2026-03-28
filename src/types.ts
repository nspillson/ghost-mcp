// src/types.ts

export interface ResourceApi {
  browse(options?: any): Promise<any>;
  read(data: any, options?: any): Promise<any>;
  add(data: any, options?: any): Promise<any>;
  edit(data: any, options?: any): Promise<any>;
  delete(data: any): Promise<any>;
}

export interface GhostApiClient {
  posts: ResourceApi;
  members: ResourceApi;
  users: ResourceApi;
  tags: ResourceApi;
  tiers: ResourceApi;
  offers: ResourceApi;
  newsletters: ResourceApi;
  invites: ResourceApi;
  roles: ResourceApi;
  webhooks: ResourceApi;
  site: { read(): Promise<any> };
}
