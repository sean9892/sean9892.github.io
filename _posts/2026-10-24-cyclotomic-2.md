---
layout: post
lang: ko
slug: cyclotomic2
title: "(Ko) Factoring with Cyclotomic polynomials - indices with a single prime factor"
---

이전 글에서는 cyclotomic polynomial에 관한 정보를 알 때 소인수분해를 빠르게 할 수 있는, 일반적인 알고리즘에 대해 이야기했었습니다.

그러니까, \(N\)의 소인수 \(p\)에 대해 \(\Phi_n(p)\)의 배수를 안다면 공개된 정보로 계산 가능한 환의 가역원 군과 automorphism을 이용해 \(p\)에 대한 정보를 추출할 수 있다는 것이었죠.

해당 논문에서는 Frobenius automorphism \(x\mapsto x^p\)가 \(\operatorname{Gal}(\mathbb{F}_{p^n}/\mathbb{F}_p)\)를 생성한다는 사실을 이용해 generator를 완전탐색하여 맞는 케이스를 항상 순회하도록 구성한 알고리즘이었습니다.

이는 다소 복잡하고 일반적인 케이스를 설명하며, 구현하기가 다소 어려운 알고리즘입니다. 이번 글에서는 \(n\)이 특정한 조건을 만족할 때 간단한 군을 만들어 factoring with cyclotomic polynomial을 쉽게 구현할 수 있는 방법을 살펴보겠습니다.

### \(n\)이 소수라면
{: id="nnn이-소수라면"}

\(n\)이 소수라면 \(\Phi_n(x)=x^{n-1}+x^{n-2}+\cdots+1=\frac{x^n-1}{x-1}\)입니다. 자연스럽게 다음과 같은 군을 생각해볼 수 있습니다.

$$
G = \mathbb{F}_{\ell^n}^\times/\mathbb{F}_{\ell}^\times
$$

\(|G|\)는 \(\Phi_n(\ell)\)이 된다는 것을 쉽게 확인할 수 있습니다. 문제는 \(G\)를 어떻게 구현하는가지만, 이는 \(G\)를 구현하지 않으면 해결됩니다. 바로, 다음의 \(H\)를 사용하는 것입니다.

$$
H=\mathbb{F}_{\ell^n}^\times
$$

\(H\)의 임의의 원소 \(x\)에 대해, \(\Phi_n(\ell)\) 거듭제곱을 계산하면, \(|H|=(\ell-1)\Phi_n(\ell)\)이므로 \(x^{\Phi_n(\ell)}\)은 크기 \((\ell-1)\)의 부분군에 위치하게 됩니다. 즉, \(y=x^{\Phi_n(\ell)}\)는 \(y^\ell=y\)를 만족하고, 이는 Frobenius mapping의 고정점이라는 것을 의미합니다. \(H\)에서 Frobenius mapping의 고정점은 \(\mathbb{F}_\ell\)의 원소뿐이므로, \(H\)를 \(n\)차 기약다항식 \(f\)에 대해 \((\mathbb{F}_\ell[\alpha]/f(\alpha))^\times\)로 인지한다면, 상수항을 제외한 항의 계수가 전부 0임을 의미합니다.

따라서, 실제 계산에는 다음 환을 사용합니다.

$$
H^\prime = (\mathbb{Z}/N\mathbb{Z})[\alpha]/f(\alpha)
$$

이는 공개된 정보만으로 완전히 계산 가능하며, 계수를 \(\ell\)로 나누어 보면 \(\mathbb{F}_{\ell^n}\)이 됩니다. \(H^\prime\)의 가역원을 고르고 알려진 \(\Phi_n(\ell)\)의 배수 \(E\)만큼 거듭제곱하면, \(\text{mod }\ell\)에서는 상수항이 아닌 항의 계수가 \(0\)이 됩니다. 따라서 \(H^\prime\)에서 계산한 해당 계수들과 \(N\)의 gcd로 인수를 찾을 수 있습니다. gcd가 \(1\)이나 \(N\)이면 다른 원소나 다항식으로 다시 시도합니다.

무작위한 monic polynomial이 기약 다항식일 확률은 대략 \(n\)에 반비례하므로, 평균 \(n\)회 시도하여 얻을 수 있습니다. 대부분의 경우 \(n\)은 그리 크지 않으므로 충분히 반복할만한 횟수입니다.

## \(n\)이 소수의 제곱이라면
{: id="nnn이-소수의-제곱이라면"}

이 경우는 유명한 예시가 하나 있는데, [WACon 2023 Quals - Cry](https://github.com/pcw109550/my-ctf-challenges/tree/master/WACon2023/Qual/cry)입니다. \(N\)의 소인수 \(\ell\)에 대해 \(\ell^2+1\)의 배수가 주어지는 경우입니다.

\(\Phi_4(\ell)=\ell^2+1\)이고, \(\mathbb{F}_{\ell^4}^\times\)의 유일한 크기 \((\ell^2-1)\)의 부분군은 \(\mathbb{F}_{\ell^2}^\times\)와 isomorphic합니다. 이 점을 활용하여, 다음과 같은 꼴의 \(\mathbb{F}_{\ell}\) 위의 기약다항식 \(f\)를 생각해봅시다.

$$
f(X)=X^4+aX^2+b
$$

한국 고교 수학에서는 **복이차식**이라는 이름으로도 불리는 형태입니다.

\(g(Y)=Y^2+aY+b\)라고 두면 \(f(X)=g(X^2)\)입니다. 만약 \(g\)가 \(\mathbb{F}_{\ell}\) 위에서 인수분해된다면 \(Y=X^2\)를 대입하여 \(f\)도 인수분해할 수 있으므로, \(g\) 역시 \(\mathbb{F}_{\ell}\) 위에서 기약입니다.

\(\alpha\)를 \(\mathbb{F}_{\ell}[X]/(f(X))\)에서 \(X\)의 상이라고 하면, \(\beta=\alpha^2\)가 생성하는 부분체는 \(\mathbb{F}_{\ell}[\beta]\simeq\mathbb{F}_{\ell^2}\)입니다. 따라서 그 가역원들의 군이 위에서 찾던 크기 \((\ell^2-1)\)의 부분군입니다.

즉, 임의의 원소를 \((\ell^2+1)\)승하면 1차, 3차항의 계수는 \(0\)이 되어야 합니다. 다음의 군으로 계산할 수 있습니다.

$$
((\mathbb{Z}/N\mathbb{Z})[\alpha]/f(\alpha))^\times
$$

## \(n\)이 소수의 거듭제곱이라면
{: id="nnn이-소수의-거듭제곱이라면"}

직전 문단의 아이디어를 활용하면, 소수의 거듭제곱인 경우로도 확장할 수 있습니다. \(n=p^k\), \(k\ge2\)일 때 \(\mathbb{F}_{\ell}\) 위에서 다음 꼴의 기약다항식 \(f\)를 선택할 수 있다고 가정합시다. 이런 꼴의 기약다항식이 모든 \(\ell,p,k\)에 대해 존재하는 것은 아니므로, 이 방법은 해당 조건을 만족할 때의 구성입니다.

$$
f(X)=g(X^p),\qquad \deg g=p^{k-1}
$$

\(f\)가 기약이므로 \(g\)도 기약입니다. \(\alpha\)를 \(\mathbb{F}_{\ell}[X]/(f(X))\simeq\mathbb{F}_{\ell^{p^k}}\)에서 \(X\)의 상이라고 하면, \(\beta=\alpha^p\)가 생성하는 부분체는 \(\mathbb{F}_{\ell}[\beta]\simeq\mathbb{F}_{\ell^{p^{k-1}}}\)입니다.

이때

$$
\Phi_{p^k}(\ell)=\frac{\ell^{p^k}-1}{\ell^{p^{k-1}}-1}
$$

이므로, 가역원을 \(\Phi_{p^k}(\ell)\)의 배수만큼 거듭제곱하면 크기 \(\ell^{p^{k-1}}-1\)의 부분군에 들어갑니다. 이는 위 부분체의 가역원들의 군입니다. 따라서 차수가 \(p\)의 배수인 항을 제외하고는 모두 계수가 \(0\)이 되어야 합니다.

마찬가지로 다음 군에서 온전히 계산할 수 있겠죠.

$$
((\mathbb{Z}/N\mathbb{Z})[\alpha]/f(\alpha))^\times
$$

## 정리

Factoring with cyclotomic polynomial은 무시할 수 없을 만큼 많은 경우에 이런 특수한 군 형성 방법을 갖고 있습니다. 특히 실용적인 경우는 대다수 \(n\)이 매우 작으므로 일반적인 군 형성 알고리즘보다 단순하게 구현할 수 있습니다.

이번 글에서는 \(n\)이 하나의 소인수만을 갖는 경우를 살펴보았습니다. 이번 글에서 활용한 아이디어와, cyclotomic polynomial 사이의 관계를 이용하면 이런 결과를 좀더 확장할 수 있습니다.

다음 글에서는 소인수가 두 개인 경우에 어떤 성질을 활용하여 단순한 군으로 factoring with cyclotomic polynomial을 구현할 수 있는지 살펴보겠습니다.
