declare module '@tryghost/admin-api' {
  interface ResourceApi {
    browse(options?: any): Promise<any>;
    read(data: any, options?: any): Promise<any>;
    add(data: any, options?: any): Promise<any>;
    edit(data: any, options?: any): Promise<any>;
    delete(data: any): Promise<any>;
  }

  interface GhostAdminAPIOptions {
    url: string;
    key: string;
    version: string;
  }

  class GhostAdminAPI {
    constructor(options: GhostAdminAPIOptions);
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

  export default GhostAdminAPI;
}
