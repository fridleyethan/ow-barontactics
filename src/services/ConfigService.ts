/**
 * Configuration service for accessing environment variables
 * Environment variables are injected at build time via webpack DefinePlugin
 */

declare const process: {
  env: {
    DB_HOST: string;
    DB_PORT: string;
    DB_NAME: string;
    DB_USER: string;
    DB_PASSWORD: string;
    DATABASE_URL: string;
    API_URL: string;
    APP_ENV: string;
  };
};

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  connectionString?: string;
}

export interface AppConfig {
  apiUrl: string;
  environment: 'development' | 'production' | 'test';
  database: DatabaseConfig;
}

export class ConfigService {
  private static instance: ConfigService;
  private config: AppConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  public static getInstance(): ConfigService {
    if (!ConfigService.instance) {
      ConfigService.instance = new ConfigService();
    }
    return ConfigService.instance;
  }

  private loadConfig(): AppConfig {
    return {
      apiUrl: process.env.API_URL || 'http://localhost:3000',
      environment: (process.env.APP_ENV as AppConfig['environment']) || 'development',
      database: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        database: process.env.DB_NAME || 'barontactics',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        connectionString: process.env.DATABASE_URL || undefined
      }
    };
  }

  /**
   * Get the full application configuration
   */
  public getConfig(): AppConfig {
    return { ...this.config };
  }

  /**
   * Get the API URL for backend requests
   */
  public getApiUrl(): string {
    return this.config.apiUrl;
  }

  /**
   * Get database configuration
   */
  public getDatabaseConfig(): DatabaseConfig {
    return { ...this.config.database };
  }

  /**
   * Check if running in development mode
   */
  public isDevelopment(): boolean {
    return this.config.environment === 'development';
  }

  /**
   * Check if running in production mode
   */
  public isProduction(): boolean {
    return this.config.environment === 'production';
  }
}
