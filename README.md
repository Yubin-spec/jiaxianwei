# 家乡味 · 游子家乡美食平台 🍜

为在他乡拼搏的游子,提供**官方认证、还原家乡味道**的美食电商平台。起步于甘肃平凉崆峒区,主打羊肉泡馍等家乡特色美食。

> 与美团/饿了么不同,这是**跨地域特产电商**(快递/冷链发全国),不做骑手和即时配送。

## 技术栈

| 层 | 技术 |
|---|---|
| 小程序 | Taro 4 + React 18 + TypeScript + Zustand + Sass |
| 后端 | Express + MongoDB(Mongoose)+ TypeScript |
| 鉴权 | 微信登录 + JWT(用户/商家/管理员三角色) |
| 支付 | 微信支付 API v3,内置「模拟模式」支持无商户号开发 |

## 目录结构

```
hometown-food/
├── client/                  # 微信小程序 (Taro + React)
│   ├── config/              # Taro 构建配置
│   └── src/
│       ├── pages/           # index 首页 / product 详情 / checkout 下单
│       │                    # orders 订单 / order-detail 详情 / profile 我的
│       │                    # merchant-apply 商家入驻 / admin 管理后台
│       ├── components/      # ProductCard 商品卡片
│       ├── services/        # request 封装 + api 接口
│       ├── stores/          # Zustand 用户状态
│       └── utils/           # 格式化 / 微信 API 工具
│
└── server/                  # Node.js 后端
    └── src/
        ├── models/          # User / Merchant / Product / Order
        ├── routes/          # auth / products / merchants / orders / admin / upload
        ├── services/        # wechat 登录 / wxpay 支付
        └── middlewares/     # JWT 鉴权 + 角色鉴权 + 错误处理
```

## 快速开始

### 1. 启动后端

```bash
cd server
npm install

# 复制 .env.example 为 .env,填入 WX_APPID / WX_APPSECRET(见「配置说明」)
cp .env.example .env

# 启动 MongoDB(需先安装并启动本地 MongoDB 服务)

npm run dev
# → http://localhost:3001
```

### 2. 启动小程序

```bash
cd client
npm install
npm run dev:weapp
```

用**微信开发者工具**打开 `client/` 目录。首次打开时把 `client/project.config.json` 里的 `appid` 换成你的小程序 AppID。

> **真机预览注意**:`client/src/services/request.ts` 里的 `BASE_URL` 默认是 `http://localhost:3001/api`,真机预览需改成电脑的局域网 IP(如 `http://192.168.x.x:3001/api`);上线需换成备案过的 HTTPS 域名。开发阶段记得在开发者工具勾选「不校验合法域名」。

## 配置说明(server/.env)

| 变量 | 说明 | 必填 |
|---|---|---|
| `WX_APPID` / `WX_APPSECRET` | 小程序 AppID 与密钥(登录用) | ✅ |
| `ADMIN_OPENIDS` | 管理员 openid,逗号分隔,登录后自动成为管理员 | 首次要 |
| `MONGO_URI` | MongoDB 连接串,默认本地 | 否 |
| `JWT_SECRET` | JWT 密钥,默认有开发值 | 否 |
| `WXPAY_MODE` | `mock`(默认,模拟支付)或 `real`(真实支付) | 否 |

**怎么知道自己的 openid?** 先填好 `WX_APPID/SECRET` 启动,用小程序登录一次,在浏览器访问 `http://localhost:3001/api/health` 确认服务正常后,通过任何一次登录请求都能看到(或临时在 `auth.ts` 的 login 接口里 `console.log(openid)`),再把它填进 `ADMIN_OPENIDS`。

## 微信支付前置条件(切真实支付前)

个人主体小程序**无法使用微信支付**,需要:

1. 小程序主体升级为**企业 / 个体工商户**
2. 到 [pay.weixin.qq.com](https://pay.weixin.qq.com) 开通**微信支付商户号**
3. 拿到并填入 `.env`:`WXPAY_MCHID`、`WXPAY_SERIAL_NO`、`WXPAY_PRIVATE_KEY`、`WXPAY_API_V3_KEY`、`WXPAY_NOTIFY_URL`,并把 `WXPAY_MODE` 改为 `real`
4. 小程序后台「微信支付」里**关联商户号**

> 真实模式下,还需按微信支付 API v3 文档补齐 `server/src/routes/orders.ts` 里 `POST /pay/notify` 的回调验签与解密逻辑(需要平台证书公钥)。

## 业务流程闭环

**游子侧**:浏览商品 → 商品详情(看还原说明/溯源) → 下单填地址 → 支付 → 查看订单/物流 → 确认收货

**商家侧**:个人中心 → 商家入驻(提交营业执照/食品许可证/门头照片) → 等审核

**平台侧(管理员)**:管理后台 → ① 审核入驻申请(通过后商家角色生效) → ② 添加/上架商品 → ③ 订单发货(填物流单号)

## 已知限制与下一步

- **支付默认模拟模式**,全流程可跑通,真实支付需商户号 + 补齐回调验签
- 商家发货暂无「只能发自己商品订单」的校验(单商家 MVP 够用,多商家前要补)
- 图片存本地 `uploads/` 目录,上线建议换腾讯云 COS
- 未做:购物车、优惠券、订阅消息通知、商家独立对账、真实物流轨迹查询(顺丰接口)

## 冷启动建议

1. 先让那家羊肉泡馍商家按标准做 5-10 份,**寄给不同城市的平凉老乡**测「还原度」,过了再上架
2. 微信老乡群/校友群私域启动,首单靠信任
3. 跑通首单后再扩品(建议配静宁烧鸡等常温可寄的平凉特产,摊薄冷链成本)
