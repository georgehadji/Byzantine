"""The network that sees the signs in a line, and the signs it knows. src/reader/network.ts runs the same layers."""
import torch.nn as nn
import torch.nn.functional as F

CLASSES = """ison oligon petasti apostrophos elafron chamili yporroi kentimata kentima ypsili vareia klasma gorgon digorgon
trigorgon argon psifiston omalon eteron antikenoma dot dots dots3 stavros diesis2 diesis4 yfesi2 yfesi4 yfesi-geniki
ph-ni ph-pa ph-vou ph-ga ph-di ph-ke ph-zo ph-ni2 ph-soft-di ph-soft-pa ph-hard-di ph-hard-pa ph-enharmonic
zygos kliton spathi m-ni m-pa m-vou m-ga m-di m-ke m-zo
diesis6 yfesi6 drone-ni drone-pa drone-vou drone-ga drone-di drone-ke drone-zo drone-melody""".split()
STRIDE = 4


class Pair(nn.Module):
    """A layer that looks at each channel alone, then one that mixes the channels."""

    def __init__(self, inputs, outputs, step=1, spread=1):
        super().__init__()
        self.d = nn.Conv2d(inputs, inputs, 3, step, spread, spread, inputs, bias=False)
        self.n = nn.BatchNorm2d(inputs)
        self.p = nn.Conv2d(inputs, outputs, 1, bias=False)
        self.m = nn.BatchNorm2d(outputs)

    def forward(self, x):
        return F.relu(self.m(self.p(F.relu(self.n(self.d(x))))))


class Net(nn.Module):
    """For each class the chance that a sign has its middle here, then how far the middle is from the point's own."""

    def __init__(self, classes=len(CLASSES)):
        super().__init__()
        self.a = nn.Conv2d(1, 16, 3, 2, 1, bias=False)
        self.an = nn.BatchNorm2d(16)
        self.b = nn.Conv2d(16, 32, 3, 2, 1, bias=False)
        self.bn = nn.BatchNorm2d(32)
        self.c1, self.c2 = Pair(32, 48), Pair(48, 48)
        self.d0, self.d1, self.d2, self.d3 = Pair(48, 64, 2), Pair(64, 64), Pair(64, 64, 1, 2), Pair(64, 64, 1, 4)
        self.u = nn.Conv2d(64, 48, 1)
        self.e = Pair(48, 64)
        self.h = nn.Conv2d(64, classes + 2, 1)
        nn.init.constant_(self.h.bias[:classes], -4.6)

    def forward(self, x):
        x = F.relu(self.bn(self.b(F.relu(self.an(self.a(x))))))
        x = self.c2(self.c1(x))
        wide = self.d3(self.d2(self.d1(self.d0(x))))
        return self.h(self.e(x + F.interpolate(self.u(wide), scale_factor=2)))
