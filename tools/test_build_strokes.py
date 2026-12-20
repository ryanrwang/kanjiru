"""Tests for tools/build_strokes.py: KanjiVG's strokes, in order, numbered."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_strokes  # noqa: E402

SVG = '''<svg><g id="kvg:StrokePaths_04e8c">
<path id="kvg:04e8c-s2" kvg:type="㇐" d="M 10.5,80 c 20, -1 40, -2 80,0"/>
<path id="kvg:04e8c-s1" kvg:type="㇐" d="M20,30c15-1,40-2,60,0"/>
</g><g id="kvg:StrokeNumbers_04e8c">
<text transform="matrix(1 0 0 1 12.25 28.50)">1</text>
<text transform="matrix(1 0 0 1 4.00 79.13)">2</text>
</g></svg>'''


class StrokesTest(unittest.TestCase):
    def test_in_order_with_numbers(self):
        out = build_strokes.strokes(SVG)
        self.assertEqual(out['s'][0], 'M20,30c15-1,40-2,60,0')
        self.assertEqual(out['s'][1], 'M 10.5,80 c 20,-1 40,-2 80,0')
        self.assertEqual(out['n'], [[12.2, 28.5], [4.0, 79.1]])

    def test_a_gap_in_the_strokes_is_an_error(self):
        with self.assertRaises(ValueError):
            build_strokes.strokes(SVG.replace('-s2"', '-s3"'))


if __name__ == '__main__':
    unittest.main()
