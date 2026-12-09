const path = require('node:path');
const { AngularWebpackPlugin } = require('@ngtools/webpack');
const { ModuleFederationPlugin } = require('webpack').container;

module.exports = {
  mode: 'production',
  context: __dirname,
  entry: {},
  output: {
    path: path.resolve(__dirname, '../Radix.Maximus/wwwroot/sidebar'),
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
      name: 'sidebar',
      library: { type: 'module' },
      filename: 'remoteEntry.js',
      exposes: { './RcComponent': './src/main.ts' },
    }),
  ],
};
