"""Teaches the network from pictures of lines with their signs marked.

Usage: python train.py out.pt steps [start.pt] [--new folder ...] [--old folder ...]

A folder holds `name.pgm`, the lines of a page under each other, each 128 points high as src/reader/lines.ts makes
them, and `name.json`: for each line a list of [sign, x, y, width, height], with x and y the middle in points. The sign
"?" marks a place nobody could name; nothing is learned there. Printed music set by computer goes under --new, scans of
old books under --old, which are drawn on a little less than half the time and are worn and thickened more.
"""
import argparse
import collections
import glob
import json
import os

import cv2
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image, ImageDraw, ImageFont

from model import CLASSES, STRIDE, Net

HEIGHT, WIDTH, BASELINE = 128, 512, 58
INDEX = {name: i for i, name in enumerate(CLASSES)}
FONT = os.path.join(os.path.dirname(__file__), '../../web/fonts/ez-fthora.ttf')
# The keys that type each sign, thin and thick. Books have too few of these to learn from.
RARE = {'ph-ni': 'dD', 'ph-pa': 'fF', 'ph-vou': 'gG', 'ph-ga': 'hH', 'ph-di': 'jJ', 'ph-ke': 'kK', 'ph-zo': 'lL', 'ph-ni2': '7&',
        'zygos': '8*', 'kliton': '9(', 'spathi': '`~', 'ph-soft-di': '2@', 'ph-soft-pa': '4$', 'ph-hard-di': '6^', 'ph-hard-pa': '1!',
        'ph-enharmonic': '0)', 'yfesi-geniki': '5%', 'diesis2': '=+', 'yfesi2': '-_', 'diesis4': ']}', 'yfesi4': '[{'}


def draw_rare():
    font = ImageFont.truetype(FONT, 48, encoding='symb', layout_engine=ImageFont.Layout.BASIC)
    signs = {}
    for name, keys in RARE.items():
        for key in keys:
            sheet = Image.new('L', (300, 300), 0)
            ImageDraw.Draw(sheet).text((150, 200), chr(0xf000 + ord(key)), font=font, fill=255, anchor='ls')
            points = np.array(sheet)
            ys, xs = np.nonzero(points > 60)
            signs.setdefault(name, []).append(points[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
    return signs


class Lines(torch.utils.data.Dataset):
    """Random pieces of lines, changed a little each time as another camera or press would."""

    def __init__(self, new, old, count):
        self.kinds, self.count, self.signs = [new, old or new], count, draw_rare()
        self.uncommon = []
        for lines in self.kinds:
            seen = collections.Counter(mark[0] for _, marks in lines for mark in marks)
            few = 0.02 * max(seen.values())
            self.uncommon.append([line for line in lines if any(m[0] in INDEX and seen[m[0]] < few for m in line[1])] or lines)

    def __len__(self):
        return self.count

    def paste(self, image, marks, r):
        names = list(self.signs)
        for _ in range(r.integers(1, 5)):
            name = names[r.integers(len(names))]
            sign = self.signs[name][r.integers(len(self.signs[name]))]
            sign = cv2.resize(sign, None, fx=(size := r.uniform(0.8, 1.25)), fy=size, interpolation=cv2.INTER_AREA)
            if r.random() < 0.5:
                sign = cv2.dilate(sign, np.ones((2, 2), np.uint8))
            h, w = sign.shape
            for _ in range(12):  # looks for white over or under the neumes
                x = int(r.integers(4, image.shape[1] - w - 4))
                y = int(r.integers(2, 34) if r.random() < 0.6 else r.integers(66, 90))
                if y + h < 126 and image[max(0, y - 2):y + h + 2, x - 3:x + w + 3].min() > 150:
                    place = image[y:y + h, x:x + w]
                    place[:] = np.minimum(place, 255 - (sign * r.uniform(0.5, 1)).astype(np.uint8))
                    marks.append([name, x + w / 2, y + h / 2, w, h])
                    break

    def __getitem__(self, _):
        r = np.random.default_rng(int(torch.randint(2**31, (1,))))
        old = int(r.random() < 0.45)
        lines = self.kinds[old] if r.random() < 0.75 else self.uncommon[old]
        image, marks = lines[r.integers(len(lines))]
        scale = r.uniform(0.85, 1.17)
        wide = int(WIDTH / scale)
        middle = marks[r.integers(len(marks))][1] if r.random() < 0.95 else r.uniform(0, image.shape[1])
        left = int(np.clip(middle - r.uniform(0.1, 0.9) * wide, 0, max(0, image.shape[1] - wide)))
        image = image[:, left:left + wide].copy()
        image = np.pad(image, ((0, 0), (0, wide - image.shape[1])), constant_values=255)
        marks = [[name, x - left, y, w, h] for name, x, y, w, h in marks]
        if r.random() < 0.35:
            self.paste(image, marks, r)
        if old and r.random() < 0.35:
            image = (cv2.erode if r.random() < 0.5 else cv2.dilate)(image, np.ones((2, 2) if r.random() < 0.6 else (1, 2), np.uint8))
        lean, tall = r.normal(0, 0.012), scale * r.uniform(0.94, 1.06)
        move = np.float32([[scale, r.normal(0, 0.03), 0], [lean, tall, BASELINE * (1 - tall) + r.normal(0, 2.2) - lean * WIDTH / 2]])
        image = cv2.warpAffine(image, move, (WIDTH, HEIGHT), flags=cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR, borderValue=255)
        image = image.astype(np.float32)
        if r.random() < 0.6:
            image = cv2.GaussianBlur(image, (0, 0), r.uniform(0.3, 1.7 if old else 1.1))
        if r.random() < 0.5:
            image = 255 - (255 - image) * r.uniform(0.6, 1.25)
        if r.random() < 0.5:
            image += r.normal(0, r.uniform(1, 14), image.shape)
        if r.random() < 0.2:
            for _ in range(r.integers(1, 25)):  # dirt
                cv2.circle(image, (int(r.integers(WIDTH)), int(r.integers(HEIGHT))), int(r.integers(0, 2)), float(r.uniform(0, 120)), -1)
        return (1 - np.clip(image, 0, 255) / 255).astype(np.float32)[None], *self.targets(marks, move, scale, tall)

    @staticmethod
    def targets(marks, move, scale, tall):
        rows, columns = HEIGHT // STRIDE, WIDTH // STRIDE
        heat = np.zeros((len(CLASSES), rows, columns), np.float32)
        offset, counts = np.zeros((3, rows, columns), np.float32), np.ones((1, rows, columns), np.float32)
        gy, gx = np.mgrid[:rows, :columns]
        for name, x, y, w, h in marks:
            x, y = move @ [x, y, 1]
            w, h = w * scale, h * tall
            u, v = x / STRIDE - 0.5, y / STRIDE - 0.5
            column, row = round(u), round(v)
            if name not in INDEX or x - w / 2 < -6 or x + w / 2 > WIDTH + 6 or not 4 <= y <= 118:
                top, bottom = int((y - h / 2) / STRIDE) - 1, int((y + h / 2) / STRIDE) + 2
                start, end = int((x - w / 2) / STRIDE) - 1, int((x + w / 2) / STRIDE) + 2
                counts[:, max(0, top):max(0, bottom), max(0, start):max(0, end)] = 0
            elif 0 <= column < columns and 0 <= row < rows:
                one = heat[INDEX[name]]
                np.maximum(one, np.exp(-((gx - u) ** 2 + (gy - v) ** 2) / (2 * 0.9**2)), out=one)
                one[row, column] = 1
                offset[:, row, column] = u - column, v - row, 1
        return heat, offset, counts


def loss_of(out, heat, offset, counts):
    """Focal loss for the middles (Law and Deng, 2018), plain distance for the offsets."""
    k = len(CLASSES)
    chance = torch.sigmoid(out[:, :k]).clamp(1e-5, 1 - 1e-5)
    there = (heat == 1).float()
    seen = there * (1 - chance) ** 2 * chance.log() + (1 - there) * (1 - heat) ** 4 * chance**2 * (1 - chance).log()
    mask = offset[:, 2:]
    away = F.smooth_l1_loss(out[:, k:] * mask, offset[:, :2] * mask, reduction='sum', beta=0.1)
    return -(seen * counts).sum() / there.sum().clamp(min=1) + away / mask.sum().clamp(min=1)


def load(folders):
    lines = []
    for path in sorted(path for folder in folders for path in glob.glob(os.path.join(folder, '*.pgm'))):
        image = cv2.imread(path, 0)
        with open(path[:-4] + '.json') as file:
            for i, marks in enumerate(json.load(file)):
                if len(marks) >= 6:
                    lines.append((image[i * HEIGHT:(i + 1) * HEIGHT], marks))
    return lines


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('out')
    parser.add_argument('steps', type=int)
    parser.add_argument('start', nargs='?')
    parser.add_argument('--new', nargs='+', required=True)
    parser.add_argument('--old', nargs='+', default=[])
    parser.add_argument('--rate', type=float, default=3e-3)
    options = parser.parse_args()
    net = Net()
    if options.start:
        net.load_state_dict(torch.load(options.start))
    data = Lines(load(options.new), load(options.old), options.steps * 12)
    loader = torch.utils.data.DataLoader(data, 12, num_workers=2)
    adam = torch.optim.AdamW(net.parameters(), options.rate, weight_decay=1e-3)
    schedule = torch.optim.lr_scheduler.OneCycleLR(adam, options.rate, total_steps=options.steps + 1, pct_start=0.15)
    average = None
    for i, (image, *targets) in enumerate(loader):
        loss = loss_of(net(image), *targets)
        adam.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(net.parameters(), 5)
        adam.step()
        schedule.step()
        average = loss.item() if average is None else 0.98 * average + 0.02 * loss.item()
        if i % 100 == 0:
            print(i, round(average, 3), flush=True)
            torch.save(net.state_dict(), options.out)
    torch.save(net.state_dict(), options.out)
