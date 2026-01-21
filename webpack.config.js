const path = require('path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyPlugin = require('copy-webpack-plugin');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');

// Load environment variables from .env file
require('dotenv').config();

module.exports = {
  entry: {
    background: './src/background/background.ts',
    desktop: './src/desktop/desktop.ts',
    ingame: './src/ingame/ingame.ts'
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'js/[name].js'
  },
  resolve: {
    extensions: ['.ts', '.js']
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: 'ts-loader',
        exclude: /node_modules/
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },
  plugins: [
    new CleanWebpackPlugin(),
    // Inject environment variables at build time
    new webpack.DefinePlugin({
      'process.env.DB_HOST': JSON.stringify(process.env.DB_HOST || 'localhost'),
      'process.env.DB_PORT': JSON.stringify(process.env.DB_PORT || '5432'),
      'process.env.DB_NAME': JSON.stringify(process.env.DB_NAME || 'barontactics'),
      'process.env.DB_USER': JSON.stringify(process.env.DB_USER || 'postgres'),
      'process.env.DB_PASSWORD': JSON.stringify(process.env.DB_PASSWORD || ''),
      'process.env.DATABASE_URL': JSON.stringify(process.env.DATABASE_URL || ''),
      'process.env.API_URL': JSON.stringify(process.env.API_URL || 'http://localhost:3000'),
      'process.env.APP_ENV': JSON.stringify(process.env.APP_ENV || 'development')
    }),
    new CopyPlugin({
      patterns: [
        { from: 'public', to: '.' }
      ]
    }),
    new HtmlWebpackPlugin({
      template: './src/background/background.html',
      filename: 'background.html',
      chunks: ['background']
    }),
    new HtmlWebpackPlugin({
      template: './src/desktop/desktop.html',
      filename: 'desktop.html',
      chunks: ['desktop']
    }),
    new HtmlWebpackPlugin({
      template: './src/ingame/ingame.html',
      filename: 'ingame.html',
      chunks: ['ingame']
    })
  ],
  devtool: 'inline-source-map'
};
