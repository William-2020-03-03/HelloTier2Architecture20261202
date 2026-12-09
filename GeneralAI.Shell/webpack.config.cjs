const path = require('node:path');
const { AngularWebpackPlugin } = require('@ngtools/webpack');
const { ModuleFederationPlugin } = require('webpack').container;

module.exports = {
  mode: 'production',
  context: __dirname,
  entry: {},
  experiments: { outputModule: true },
  output: {
    path: path.resolve(__dirname, '../Radix.Maximus/wwwroot/general-ai'),
    publicPath: 'auto',
    module: true,
  },
  resolve: { extensions: ['.ts', '...'] },
  module: {
    rules: [
      { test: /\.ts$/, loader: '@ngtools/webpack' },
      {
        test: /\.m?js$/,
        include: /[\\/]node_modules[\\/]@angular[\\/]/,
        loader: 'babel-loader',
        options: {
          babelrc: false,
          configFile: false,
          plugins: ['@angular/compiler-cli/linker/babel'],
        },
      },
    ],
  },
  plugins: [
    new AngularWebpackPlugin({ tsconfig: path.resolve(__dirname, 'tsconfig.json') }),
    new ModuleFederationPlugin({
      name: 'generalAi',
      library: { type: 'module' },
      filename: 'remoteEntry.js',
      exposes: { './RcModule': './src/main.ts' },
    }),
  ],
};
