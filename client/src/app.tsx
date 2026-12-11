import { PropsWithChildren } from 'react';
import Taro, { useLaunch } from '@tarojs/taro';
import { login } from './services/api';
import { useUserStore } from './stores/user';
import './app.scss';

function App({ children }: PropsWithChildren) {
  // 静默登录:拿到 code 换 token + 用户信息
  useLaunch(() => {
    const token = Taro.getStorageSync('token');
    if (token) return;
    Taro.login()
      .then(({ code }) => login(code))
      .then((res) => {
        Taro.setStorageSync('token', res.token);
        useUserStore.getState().setUser(res.user);
      })
      .catch(() => {
        // 静默登录失败不影响浏览(下单等需登录的页面会再次触发)
      });
  });

  return <>{children}</>;
}

export default App;
