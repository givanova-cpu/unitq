import { APIRequestContext } from '@playwright/test';

export class ApiClient {
  private request: APIRequestContext;
  private baseURL: string;

  constructor(request: APIRequestContext, baseURL: string) {
    this.request = request;
    this.baseURL = baseURL;
  }

  async get<T>(endpoint: string): Promise<T> {
    const response = await this.request.get(`${this.baseURL}${endpoint}`);
    return response.json() as T;
  }

  async post<T>(endpoint: string, body: object): Promise<T> {
    const response = await this.request.post(`${this.baseURL}${endpoint}`, {
      data: body,
    });
    return response.json() as T;
  }

  async delete(endpoint: string): Promise<number> {
    const response = await this.request.delete(`${this.baseURL}${endpoint}`);
    return response.status();
  }
}
