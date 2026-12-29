"""Writes trained weights as the TypeScript file that the app reads.

Usage: python export.py model.pt ../../src/reader/weights.ts
"""
import base64
import sys

import numpy as np
import torch

from model import CLASSES, Net

net = Net()
net.load_state_dict(torch.load(sys.argv[1]))
layers, data = [], b''


def add(conv, norm=None):
    """One layer, with the normalisation that follows it worked in. Weights become whole numbers from -127 to 127."""
    global data
    weights = conv.weight.detach().numpy().astype(np.float64).reshape(conv.out_channels, -1)
    bias = np.zeros(conv.out_channels) if conv.bias is None else conv.bias.detach().numpy().astype(np.float64)
    if norm is not None:
        scale = (norm.weight / torch.sqrt(norm.running_var + norm.eps)).detach().numpy()
        weights = weights * scale[:, None]
        bias = bias * scale + norm.bias.detach().numpy() - norm.running_mean.numpy() * scale
    unit = np.abs(weights).max(1) / 127
    unit[unit == 0] = 1
    whole = np.clip(np.round(weights / unit[:, None]), -127, 127).astype(np.int8)
    data += unit.astype('<f4').tobytes() + bias.astype('<f4').tobytes() + whole.tobytes()
    layers.append(f"{{ from: {conv.in_channels}, to: {conv.out_channels}, size: {conv.kernel_size[0]}, step: {conv.stride[0]}, "
                  f"spread: {conv.dilation[0]}, depth: {str(conv.groups > 1).lower()} }}")


def pair(block):
    add(block.d, block.n)
    add(block.p, block.m)


add(net.a, net.an)
add(net.b, net.bn)
for block in (net.c1, net.c2, net.d0, net.d1, net.d2, net.d3):
    pair(block)
add(net.u)
pair(net.e)
add(net.h)

names = [', '.join(f"'{name}'" for name in CLASSES[i:i + 8]) for i in range(0, len(CLASSES), 8)]
lines = ['// Written by tools/train-reader/export.py. What the network learned, and from what, is in docs/reader.md.',
         "import type { Weights } from './network.ts';", '', 'export const WEIGHTS: Weights = {', '  classes: [',
         *(f'    {row},' for row in names), '  ],', '  layers: [', *(f'    {layer},' for layer in layers), '  ],',
         f"  data: '{base64.b64encode(data).decode()}',", '};', '']
with open(sys.argv[2], 'w') as file:
    file.write('\n'.join(lines))
