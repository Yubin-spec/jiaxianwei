import Taro from '@tarojs/taro';

// 订阅消息模板 ID(需替换为微信公众平台「订阅消息」申请的真实 ID);为空则不触发授权
export const ORDER_TPL_ID = '';
export const SHIP_TPL_ID = '';

// 请求订阅授权(需在用户主动点击等时机调用);模板 ID 为空时静默跳过
export const requestSubscribe = (tmplIds: string[]) => {
  const valid = tmplIds.filter(Boolean);
  if (!valid.length) return;
  Taro.requestSubscribeMessage({
    tmplIds: valid,
    success: () => {},
    fail: () => {},
  });
};
